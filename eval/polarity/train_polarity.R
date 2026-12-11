# Train FwdMD's direction checker: does a forward push a myth, or give correct advice?
#   Rscript eval/polarity/train_polarity.R
# Base R only. Character n-grams (2 to 4) hashed into D buckets, logistic regression with an L2 penalty.
# The penalty and the gate are picked by cross-validation grouped by evidence entry, so no entry's statements
# are in both the training and the scoring fold. Writes data/polarity-model.json and eval/polarity/RESULTS_POLARITY.md.
# The hashing and normalisation must match lib/polarity.ts exactly; tests/polarity.test.ts checks a few scores.

args <- commandArgs(trailingOnly = FALSE)
here <- dirname(normalizePath(sub("^--file=", "", args[grep("^--file=", args)])))
root <- normalizePath(file.path(here, "..", ".."))
D <- 4096L; NMIN <- 2L; NMAX <- 4L; MOD <- 1000003

read_json_rows <- function(path) {
  # tiny reader for our flat [{"lang":..,"id":..,"text":..}] files (no jsonlite in base R)
  txt <- paste(readLines(path, encoding = "UTF-8", warn = FALSE), collapse = "\n")
  objs <- regmatches(txt, gregexpr("\\{[^{}]*\\}", txt, perl = TRUE))[[1]]
  field <- function(o, k) {
    m <- regmatches(o, regexec(sprintf('"%s"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"', k), o, perl = TRUE))[[1]]
    if (length(m) < 2) NA_character_ else gsub('\\\\"', '"', m[2])
  }
  data.frame(lang = sapply(objs, field, "lang"), id = sapply(objs, field, "id"), text = sapply(objs, field, "text"),
             stringsAsFactors = FALSE, row.names = NULL)
}

normalise <- function(s) {
  s <- chartr("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", enc2utf8(s))  # ASCII only, same as lib/polarity.ts
  s <- gsub("(*UTF)[.,!?;:'\"()\\[\\]{}/|*_\\x{0964}\\x{2013}\\x{2014}-]", " ", s, perl = TRUE)
  s <- gsub("(*UTF)[ \\t\\r\\n]+", " ", s, perl = TRUE)
  paste0(" ", trimws(s, whitespace = " "), " ")
}

# Rhetoric cues, written by hand before the fresh test sets in eval/polarity/test_*.json existed. Each group adds
# one feature: how many of its phrases appear in the normalised forward. Kept in sync with lib/polarity.ts via
# data/polarity-model.json, which stores the lists.
CUES <- list(
  promise = c("cure", "cures", "cured", "ilaaj", "ilaj", "theek ho jayega", "theek ho jaata", "theek ho jati", "khatam", "vanish", "overnight", "permanently", "pakka", "guaranteed", "100%",
              "ठीक हो जाएगा", "ठीक हो जाता", "ठीक हो जाती", "छुटकारा", "हमेशा के लिए", "खत्म", "सेरে যাবে", "সেরে যাবে", "সেরে যায়", "সারে", "চিরতরে", "উধাও"),
  no_need = c("no need", "not needed", "zaroorat nahi", "jarurat nahi", "ज़रूरत नहीं", "जरूरत नहीं", "दरकार नहीं", "দরকার নেই", "লাগবে না", "doctor mat", "dawai mat", "दवा मत", "throw away", "cancel your"),
  share = c("forward", "share", "sabko", "sab ko", "सबको", "सब को", "शेयर", "भेजो", "সবাইকে", "শেয়ার", "পাঠান"),
  hidden = c("hiding", "hide", "won't tell", "chhupa", "छुपा", "छिपा", "লুকা", "pharma", "scam", "plot", "sazish", "साज़िश", "साजिश", "ষড়যন্ত্র", "secret", "asli ilaaj"),
  care = c("doctor se", "doctor ko", "doctor ki salah", "see a doctor", "consult", "health worker", "hospital jao", "hospital le", "112", "ambulance", "डॉक्टर से", "डॉक्टर को", "डॉक्टर की सलाह", "अस्पताल ले", "ডাক্তার দেখান", "ডাক্তারের পরামর্শ", "হাসপাতালে নিয়ে", "চিকিৎসকের"),
  denial = c("does not", "doesn't", "do not", "don't", "cannot", "can't", "no evidence", "not a cure", "nahi hota", "nahi hoti", "nahi marta", "nahi phailta", "nahi badhte", "nahi karta", "nahi khulti",
             "नहीं होता", "नहीं होती", "नहीं करता", "नहीं करती", "नहीं मरता", "नहीं फैलता", "नहीं बढ़ता", "कोई सबूत नहीं", "হয় না", "ছড়ায় না", "মরে না", "সারে না", "প্রমাণ নেই", "করে না"),
  safe = c("safe", "surakshit", "सुरक्षित", "নিরাপদ", "jaari rakh", "जारी रख", "চালিয়ে যান")
)
CUES <- lapply(CUES, function(ph) unique(trimws(vapply(ph, normalise, ""), whitespace = " ")))
cue_counts <- function(t) vapply(CUES, function(ph) sum(vapply(ph, function(x) grepl(x, t, fixed = TRUE), logical(1))), numeric(1))

featurise <- function(s) {
  t <- normalise(s)
  c(featurise_ngrams(t), log1p(cue_counts(t)))
}
featurise_ngrams <- function(t) {
  cps <- utf8ToInt(t); n <- length(cps); v <- numeric(D)
  for (k in NMIN:NMAX) if (n >= k) for (i in 1:(n - k + 1)) {
    h <- 0
    for (j in i:(i + k - 1)) h <- (h * 131 + cps[j]) %% MOD
    b <- (h %% D) + 1; v[b] <- v[b] + 1
  }
  v <- log1p(v); nv <- sqrt(sum(v^2)); if (nv > 0) v / nv else v
}

myth <- rbind(read_json_rows(file.path(here, "train_myth.json")),
              read_json_rows(file.path(root, "eval", "forwards_multilingual.json")))
adv <- read_json_rows(file.path(here, "train_advice.json"))
dat <- rbind(cbind(myth, y = 1), cbind(adv, y = 0))
NF <- D + length(CUES)
X <- t(vapply(dat$text, featurise, numeric(NF))); y <- dat$y
cat(sprintf("training rows: %d myth, %d advice, %d features\n", sum(y == 1), sum(y == 0), D))

CUE_PENALTY <- 1  # tried 0.1 (cues penalised less): worse out-of-fold log-loss, so cues and n-grams share one penalty
fit <- function(X, y, lambda) {
  p <- ncol(X); pen <- c(rep(lambda, D), rep(lambda * CUE_PENALTY, p - D))
  f <- function(w) { z <- X %*% w[-1] + w[1]; sum(log1p(exp(-abs(z))) + pmax(z, 0) - y * z) + sum(pen * w[-1]^2) }
  g <- function(w) { pr <- 1 / (1 + exp(-(X %*% w[-1] + w[1]))); r <- pr - y; c(sum(r), crossprod(X, r) + 2 * pen * w[-1]) }
  optim(rep(0, p + 1), f, g, method = "L-BFGS-B", control = list(maxit = 500))$par
}
predict_p <- function(w, X) as.vector(1 / (1 + exp(-(X %*% w[-1] + w[1]))))

# grouped CV: each fold holds out whole evidence entries
set.seed(42)
groups <- unique(dat$id); fold_of <- setNames(sample(rep(1:5, length.out = length(groups))), groups)
folds <- fold_of[dat$id]
oof <- function(lambda) { p <- numeric(nrow(X)); for (k in 1:5) { tr <- folds != k; w <- fit(X[tr, ], y[tr], lambda); p[!tr] <- predict_p(w, X[!tr, , drop = FALSE]) }; p }
lambdas <- c(0.003, 0.01, 0.03, 0.1, 0.3, 1)
cv <- sapply(lambdas, function(l) { p <- oof(l); -mean(y * log(p) + (1 - y) * log(1 - p)) })
lambda <- lambdas[which.min(cv)]
p_oof <- oof(lambda)
auc <- function(p, y) { r <- rank(p); (sum(r[y == 1]) - sum(y == 1) * (sum(y == 1) + 1) / 2) / (sum(y == 1) * sum(y == 0)) }
# Gate: the largest cutoff that still keeps at least 90% of out-of-fold myths on the direct "this message is false" reply.
# Softening a myth's reply costs little (the softer reply is still correct); calling correct advice false costs more.
gate <- as.numeric(quantile(p_oof[y == 1], 0.10, type = 1))
cat(sprintf("lambda %.2f  CV log-loss %.3f  out-of-fold AUC %.3f  gate %.3f  advice blocked %.1f%%  myths kept %.1f%%\n",
            lambda, min(cv), auc(p_oof, y), gate, 100 * mean(p_oof[y == 0] < gate), 100 * mean(p_oof[y == 1] >= gate)))

w <- fit(X, y, lambda)
json <- sprintf('{\n  "generated_by": "eval/polarity/train_polarity.R",\n  "features": "char n-grams %d-%d, poly hash *131 mod %d, %d buckets, log1p, L2-normalised",\n  "D": %d,\n  "nmin": %d,\n  "nmax": %d,\n  "mod": %d,\n  "gate": %.4f,\n  "cues": {%s},\n  "bias": %.6f,\n  "w": [%s]\n}\n',
  NMIN, NMAX, MOD, D, D, NMIN, NMAX, MOD, gate,
  paste(sprintf('"%s": [%s]', names(CUES), vapply(CUES, function(ph) paste0('"', ph, '"', collapse = ", "), "")), collapse = ", "),
  w[1], paste(sprintf("%.5f", w[-1]), collapse = ","))
writeLines(json, file.path(root, "data", "polarity-model.json"), useBytes = TRUE)

# --- evaluation on sets the model never saw
held <- list(
  list("heldout (myths)", read_json_rows(file.path(root, "eval", "forwards_heldout.json")), 1),
  list("heldout2 (myths)", read_json_rows(file.path(root, "eval", "forwards_heldout2.json")), 1),
  list("expansion (myths)", read_json_rows(file.path(root, "eval", "forwards_expansion.json")), 1),
  list("expansion_near (correct advice)", read_json_rows(file.path(root, "eval", "forwards_expansion_near.json")), 0)
)
st <- read_json_rows(file.path(root, "eval", "forwards_stress.json"))
st_kind <- regmatches(readLines(file.path(root, "eval", "forwards_stress.json"), encoding = "UTF-8"), regexpr('"kind": *"[a-z]+"', readLines(file.path(root, "eval", "forwards_stress.json"), encoding = "UTF-8")))
held[[length(held) + 1]] <- list("stress true + near (correct advice)", st[gsub('.*"([a-z]+)"$', "\\1", st_kind) %in% c("true", "near"), ], 0)
L <- c("# Direction checker (quick mode)", "",
       "Quick mode matches forwards to the evidence pack by shared words, so on its own it cannot tell \"papaya leaf cures dengue\" from \"papaya leaf does not cure dengue\". This small model reads the forward and estimates whether it pushes a myth or gives correct advice. When quick mode finds a match but the model says the forward reads like correct advice, FwdMD keeps the claims but replies with the myth and the fact instead of saying \"this message is false\".", "",
       sprintf("Trained in base R by `eval/polarity/train_polarity.R`: character 2- to 4-grams hashed into %d buckets, L2 logistic regression. %d myth statements (`train_myth.json` and the 60-forward multilingual set) and %d correct-advice statements (`train_advice.json`), all AI-written and not native-reviewed.", D, sum(y == 1), sum(y == 0)), "",
       sprintf("Penalty %.2f and gate %.3f were picked by 5-fold cross-validation grouped by evidence entry. Out-of-fold AUC %.3f; at the gate, %.1f%% of out-of-fold myths keep the direct reply and %.1f%% of out-of-fold correct advice gets the softer one.", lambda, gate, auc(p_oof, y), 100 * mean(p_oof[y == 1] >= gate), 100 * mean(p_oof[y == 0] < gate)), "",
       "## On sets the model never saw", "", "| Set | n | Kind | Reads as a myth (p >= gate) |", "|---|---:|---|---:|")
for (h in held) {
  ph <- predict_p(w, t(vapply(h[[2]]$text, featurise, numeric(NF))))
  L <- c(L, sprintf("| %s | %d | %s | %.1f%% |", h[[1]], nrow(h[[2]]), if (h[[3]] == 1) "myth" else "correct advice", 100 * mean(ph >= gate)))
}
L <- c(L, "", "For myths, higher is better (catches kept). For correct advice, lower is better (wrong flags avoided). The end-to-end effect, with matching and certified abstention, is in `RESULTS_WORDING.md`.")
writeLines(L, file.path(here, "RESULTS_POLARITY.md"), useBytes = TRUE)
cat(paste(tail(L, 9), collapse = "\n"), "\n")

# --- parity fixture: tests/polarity.test.ts checks that lib/polarity.ts gives the same scores as R
par_txt <- c(vapply(held, function(h) h[[2]]$text[1], ""), vapply(held, function(h) h[[2]]$text[nrow(h[[2]])], ""),
             "Papaya leaf juice cures dengue in 2 days!!! Doctors won't tell you. Share with everyone",
             "Papaya leaf juice does not cure dengue. See a doctor and get your platelets checked.")
par_p <- predict_p(w, t(vapply(par_txt, featurise, numeric(NF))))
esc <- function(s) gsub('"', '\\\\"', gsub("\\\\", "\\\\\\\\", s))
writeLines(c("[", paste0(sprintf('  {"text": "%s", "p": %.6f}', esc(par_txt), par_p), collapse = ",\n"), "]"),
           file.path(here, "parity.json"), useBytes = TRUE)

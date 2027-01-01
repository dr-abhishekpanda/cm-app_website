# Reference for the results of a class: Rscript --vanilla tools/refgen/itemanalysis_ref.R > tests/ref/itemanalysis.json
# KR-20 and the correlation of each question with the rest come from psych::alpha; the discrimination between the best and the
# weakest third is worked out here from ranks, with students at the border sharing its places.
suppressMessages({ library(psych); library(jsonlite) })
set.seed(20270101)
third <- function(tot, up) {
  k <- max(1, floor(length(tot) / 3 + 0.5)); s <- if (up) -tot else tot
  # the mean weight over all orders of tied students: places k filled from the top
  lo <- rank(s, ties.method = "min"); hi <- rank(s, ties.method = "max")
  pmin(1, pmax(0, (k - lo + 1) / (hi - lo + 1)))
}
case <- function(n, k, spread) {
  a <- rnorm(n); b <- rnorm(k, -0.3, 1); s <- runif(k, -0.2, spread)
  x <- sapply(seq_len(k), function(j) rbinom(n, 1, plogis(s[j] * a - b[j])))
  tot <- rowSums(x); kk <- max(1, floor(n / 3 + 0.5))
  al <- suppressWarnings(suppressMessages(alpha(x, check.keys = FALSE, warnings = FALSE)))
  # psych drops questions that everybody answered alike, so the whole test is done by hand as well
  r <- sapply(seq_len(k), function(j) if (sd(x[, j]) > 0) cor(x[, j], tot - x[, j]) else NA)
  keep <- apply(x, 2, sd) > 0
  stopifnot(all(abs(al$item.stats$r.drop - r[keep]) < 1e-9))
  list(n = n, k = k, x = apply(x, 1, paste, collapse = ""), p = colMeans(x), r = r,
       d = as.vector(t(x) %*% (third(tot, TRUE) - third(tot, FALSE)) / kk), sd = sd(tot),
       kr20 = if (all(keep)) al$total$raw_alpha else k / (k - 1) * (1 - sum(apply(x, 2, var)) / var(tot)))
}
out <- lapply(list(c(12, 10, 1.5), c(30, 20, 1.5), c(38, 20, 1), c(100, 50, 1.2), c(148, 50, 0.9), c(10, 5, 2), c(61, 15, 1.8)), function(v) case(v[1], v[2], v[3]))
cat(toJSON(list(source = paste("psych", packageVersion("psych"), R.version.string), cases = out), digits = 12, auto_unbox = TRUE, na = "null"))

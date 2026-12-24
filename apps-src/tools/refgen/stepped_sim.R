# A check of the stepped-wedge power calculation by simulation. It is not part of the tests: it takes some
# minutes, and its results are in BUILD-LOG.md (24 December 2026).
# Trials are simulated as the mean of each cluster in each period, analysed with a linear mixed model
# (fixed effects for periods and intervention, a random effect for cluster), and tested by the normal
# distribution, by t with cluster-periods - periods - 1 degrees of freedom, by t with clusters - periods - 1
# (the choice for GEE of Li, Turner and Preisser 2018) and with Satterthwaite's degrees of freedom.
# Run: Rscript --vanilla tools/refgen/stepped_sim.R <seed> <trials> (needs lmerTest)
suppressMessages(library(lmerTest))
args <- commandArgs(TRUE); set.seed(as.integer(args[1])); nsim <- as.integer(args[2])

wedge <- function(S, gap = 0) { T <- S + 1 + gap; t(sapply(1:S, function(s) { x <- rep(0, T); x[(s + 1):T] <- 1; if (gap) x[s + 1] <- NA; x })) }
one <- function(sizes, rows, m, sd2, icc, cac, delta) {
  I <- sum(sizes); T <- ncol(rows); X <- rows[rep(seq_along(sizes), sizes), , drop = FALSE]
  y <- rnorm(I, 0, sqrt(icc * cac * sd2)) + matrix(rnorm(I * T, 0, sqrt(icc * (1 - cac) * sd2 + (1 - icc) * sd2 / m)), I, T) + matrix(rep(cumsum(rnorm(T, 0, .3)), each = I), I, T)
  d <- na.omit(data.frame(y = c(y + delta * X), x = c(X), cluster = factor(rep(1:I, T)), period = factor(rep(1:T, each = I))))
  s <- summary(suppressMessages(suppressWarnings(lmer(y ~ period + x + (1 | cluster), d))), ddf = "Satterthwaite")$coefficients["x", ]
  stat <- abs(s[["Estimate"]] / s[["Std. Error"]]); gee <- I - T - 1
  c(stat > qnorm(.975), stat > qt(.975, nrow(d) - T - 1), if (gee > 0) stat > qt(.975, gee) else NA, s[["Pr(>|t|)"]] < .05, s[["df"]])
}
run <- function(name, sizes, rows, m, sd2, icc, cac, delta) for (e in c(0, delta)) {
  r <- rowMeans(replicate(nsim, one(sizes, rows, m, sd2, icc, cac, e)))
  cat(sprintf("%-40s effect %.3f: normal %.3f, t (cells) %.3f, t (GEE) %.3f, Satterthwaite %.3f (mean df %.0f, cells rule %d)\n", name, e, r[1], r[2], r[3], r[4], r[5], sum(sizes) * sum(!is.na(rows[1, ])) - ncol(rows) - 1))
}
run("4 clusters, 4 steps", rep(1, 4), wedge(4), 60, 1, .05, .8, .35)
run("6 clusters, 3 steps", rep(2, 3), wedge(3), 60, 1, .05, .8, .35)
run("12 clusters, 4 steps, a period left out", rep(3, 4), wedge(4, 1), 60, 1, .05, .8, .22)
if (length(args) > 2) {
  v <- (.4 * .6 + .5 * .5) / 2
  run("17 clusters, 3 steps", c(6, 5, 6), wedge(3), 60, v, .05, .8, .1)
  run("20 clusters, 3 steps", c(7, 6, 7), wedge(3), 60, v, .05, .8, .1)
  run("10 clusters, 5 steps", rep(2, 5), wedge(5), 50, 1, .1, 1, .2)
}

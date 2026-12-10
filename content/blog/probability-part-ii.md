---
title: "Probability for Machine Learning (Part II): Entropy & Estimation"
excerpt: "Deep dive into Maximum Likelihood Estimation, Information Theory, and the mathematical roots of neural network loss functions."
tags: ["Mathematics"]
author: "MLDSN Nepal"
authorRole: "Editorial Team"
date: "2026"
order: 4
---
In Part I, we saw how probability forms the foundation of machine learning. In real life, however, we rarely know the true underlying rules (the "true probability distribution") that generated our data. Part II bridges theory to practice by exploring how we estimate model parameters and measure uncertainty — concepts that directly power how neural networks learn.

## 1. Maximum Likelihood Estimation (MLE)

Imagine you have a bag of marbles with unknown proportions of colors. You draw some marbles and want to guess the most likely mix inside the bag. This is the core problem MLE solves.

In machine learning, we don't know the true distribution *p(data)*. Instead, we propose a model with adjustable parameters *θ* and ask: which *θ* makes our observed data most probable? We maximize the **likelihood function**:

:::callout The Likelihood Function
**L(θ) = ∏ p(xᵢ | θ)**

Products are messy for computers, so we take the natural log (log-likelihood):

**ℓ(θ) = ∑ log p(xᵢ | θ)**
:::

Maximizing this is the same as minimizing the negative log-likelihood — which turns out to be exactly the cross-entropy loss used in training most neural network classifiers today. MLE exists because we need a principled, statistically sound way to fit models to data when we only have samples, not the full truth.

## 2. Information Theory: Quantifying Uncertainty

Life (and data) is full of uncertainty. Information Theory, developed by Claude Shannon during World War II to improve communication systems, gives us tools to measure it.

The key idea is **Shannon Entropy**, which tells us how unpredictable a distribution is:

:::callout Entropy Formula
**H(X) = - ∑ p(x) log p(x)**
:::

High entropy = very uncertain (hard to compress). Low entropy = more predictable.

In ML, we compare our model's predicted distribution *q* to the true one *p* using:

- **Kullback-Leibler (KL) Divergence**: How much extra "surprise" we get by using the wrong distribution.
- **Cross-Entropy**: *H(p, q) = H(p) + D_KL(p || q)*. Since the true entropy *H(p)* is fixed, minimizing cross-entropy during training is the same as minimizing KL divergence.

These ideas are why your classification loss functions work and appear in advanced techniques like GANs and variational autoencoders.

## 3. Regularization as Bayesian Thinking

Models can memorize training data and fail on new examples (overfitting). Weight Decay (L2 regularization) helps prevent this.

From a Bayesian viewpoint, this is **Maximum A Posteriori (MAP)** estimation — we combine the likelihood of the data with our prior beliefs about the parameters:

:::callout MAP Estimation
**θ_MAP = argmax [ log p(data | θ) + log p(θ) ]**
:::

Assuming weights are normally distributed around zero turns the prior into the familiar *-λ||θ||²* penalty in your loss function.

## Summary for Practitioners

MLE gives us loss functions, entropy and KL divergence power modern training objectives, and MAP explains why regularization works. Understanding these turns you from someone who just calls `model.fit()` into someone who knows why the math matters.

> "Every modern neural network loss function is secretly built on these fundamental statistical principles."

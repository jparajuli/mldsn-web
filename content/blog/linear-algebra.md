---
title: "Linear Algebra for Machine Learning (Part I)"
excerpt: "Vectors, matrices and transformations form the mathematical backbone of every ML algorithm. This guide builds intuition before formulas."
tags: ["Mathematics"]
author: "MLDSN Nepal"
authorRole: "Editorial Team"
date: "2020"
order: 7
---
Machine learning algorithms operate almost entirely on numbers arranged in specific structures — vectors and matrices. Without a working understanding of linear algebra, many ML concepts remain opaque.

## Why Linear Algebra Matters in ML

Every dataset you work with is a matrix. Every neural network layer performs a matrix multiplication. PCA uses eigenvectors. Image data is stored as multi-dimensional arrays.

:::callout Core objects you need to master
**Scalars** — single numbers (e.g. a learning rate of 0.01)
**Vectors** — ordered lists of numbers representing a point or direction in space
**Matrices** — rectangular grids of numbers; the workhorse of ML computation
**Tensors** — generalised multi-dimensional arrays (what PyTorch and TensorFlow use)
:::

## Vectors: Intuition First

Think of a vector as an arrow in space. A 2D vector `[3, 4]` points 3 units right and 4 units up from the origin.

Key vector operations:

- **Addition** — add element-wise; geometrically chains two arrows
- **Scalar multiplication** — stretches or shrinks the arrow
- **Dot product** — measures how aligned two vectors are; fundamental to attention
- **Norm (length)** — ||v|| = sqrt(v1^2 + v2^2 + ...) used in regularisation

## Matrices: The Workhorses

A matrix is a 2D array with *m* rows and *n* columns. In ML your dataset of 1000 samples with 20 features is a `1000 x 20` matrix.

### Matrix Multiplication

Given matrix **A** (m x k) and **B** (k x n), their product **C = AB** is (m x n). Each element is the dot product of a row of A with a column of B — exactly what a neural network layer does.

> A matrix does not just hold numbers — it encodes a transformation of space. Learning to see this separates a practitioner from someone who merely applies formulas.

## What's Coming in Part II

Part II will cover **eigenvalues and eigenvectors** (the engine of PCA), **matrix decompositions** (SVD, LU), and **solving systems of linear equations** as they appear in linear regression and optimisation.

"""Computes the tolerance of the M/M/1/K literature test of the engine.

Usage, from the repository root:

    python3 -I libs/sim-engine/measurements/literature/mm1k_variance.py

The test estimates the share of lost arrivals, p_K = rho^K (1 - rho) /
(1 - rho^(K+1)), by the mean over the replications of lost / arrivals in the
window. This script prints p_K, the asymptotic variance of that share and the
band of 4 standard errors the test uses.

The variance is an own calculation, not a published value. The queue is a
birth and death chain on 0..K; an arrival in state K is lost and leaves the
state as it is. By the delta method, lost / arrivals - p_K is about
Y(T) / (lambda T), with Y counting +1 - p_K per lost arrival and -p_K per
accepted one. The asymptotic variance of Y(T) / T is the sum over states x
and transitions e of pi_x r_e(x) (w_e + h(y_e) - h(x))^2, where h = D g solves
the Poisson equation Q h = -g, g(x) is the mean rate of Y in state x and
D = (Pi - Q)^-1 - Pi is the deviation matrix of the chain. Every step is exact,
with fractions, until the square root.

The rates, the window (510,000 s less a warm-up of 500 min) and the 10
replications are those of the default scenario of `makeMm1Plant` and of the
test; change them together.
"""

import math
from fractions import Fraction

ARRIVAL_PER_SEC = Fraction(1, 75)
SERVICE_PER_SEC = Fraction(1, 60)
CAPACITY = 5
WINDOW_SEC = 510_000 - 500 * 60
REPLICATION_COUNT = 10
STANDARD_ERRORS = 4


def solve(matrix, vector):
    """Solves matrix x = vector by Gauss-Jordan elimination over fractions."""
    size = len(vector)
    rows = [list(row) + [value] for row, value in zip(matrix, vector)]

    for col in range(size):
        pivot = next(row for row in range(col, size) if rows[row][col] != 0)
        rows[col], rows[pivot] = rows[pivot], rows[col]
        pivot_value = rows[col][col]
        rows[col] = [value / pivot_value for value in rows[col]]

        for row in range(size):
            if row != col and rows[row][col] != 0:
                factor = rows[row][col]
                rows[row] = [a - factor * b for a, b in zip(rows[row], rows[col])]

    return [row[size] for row in rows]


def stationary(states):
    """The stationary distribution of the birth and death chain."""
    rho = ARRIVAL_PER_SEC / SERVICE_PER_SEC
    weights = [rho**state for state in states]
    total = sum(weights)

    return [weight / total for weight in weights]


def transitions(state, loss_share):
    """The transitions out of a state: (rate, weight in Y, next state)."""
    moves = []

    if state < CAPACITY:
        moves.append((ARRIVAL_PER_SEC, -loss_share, state + 1))
    else:
        moves.append((ARRIVAL_PER_SEC, 1 - loss_share, state))

    if state > 0:
        moves.append((SERVICE_PER_SEC, Fraction(0), state - 1))

    return moves


def main():
    states = range(CAPACITY + 1)
    pi = stationary(states)
    loss_share = pi[CAPACITY]
    generator = [[Fraction(0)] * len(states) for _ in states]

    for state in states:
        for rate, _, target in transitions(state, loss_share):
            if target != state:
                generator[state][target] += rate
                generator[state][state] -= rate

    mean_rate = [
        sum(rate * weight for rate, weight, _ in transitions(state, loss_share))
        for state in states
    ]
    pi_minus_generator = [
        [pi[col] - generator[row][col] for col in states] for row in states
    ]
    fundamental_times_g = solve(pi_minus_generator, mean_rate)
    mean_of_g = sum(p * g for p, g in zip(pi, mean_rate))
    h = [value - mean_of_g for value in fundamental_times_g]
    variance_y = sum(
        pi[state] * rate * (weight + h[target] - h[state]) ** 2
        for state in states
        for rate, weight, target in transitions(state, loss_share)
    )
    variance_share = variance_y / (ARRIVAL_PER_SEC**2 * WINDOW_SEC * REPLICATION_COUNT)
    standard_error = math.sqrt(variance_share)

    print(f"p_K = {loss_share} = {float(loss_share):.6f}")
    print(f"mean rate of Y (must be 0) = {mean_of_g}")
    print(f"asymptotic variance of Y(T) / T = {float(variance_y):.6e} per s")
    print(
        f"standard error of one replication of {WINDOW_SEC} s = "
        f"{math.sqrt(variance_share * REPLICATION_COUNT):.6f}"
    )
    print(f"standard error of the mean of {REPLICATION_COUNT} = {standard_error:.6f}")
    print(
        f"band of {STANDARD_ERRORS} standard errors = "
        f"[{float(loss_share) - STANDARD_ERRORS * standard_error:.6f}, "
        f"{float(loss_share) + STANDARD_ERRORS * standard_error:.6f}]"
    )


main()

# 0011 — Statement import provenance and undo

**Status** Accepted

**Date** 2026-12-05

Statement import uses a user-owned batch record and a nullable transaction reference. The batch record and transactions are written atomically. Undo removes rows in the authenticated user’s batch and marks the batch as undone. The batch ID makes a retried confirmation safe, and the preview signature catches changed duplicate matches before commit.

The separate table retains a compact history when rows are edited or removed. Storing an undo list on the client would make provenance depend on a specific browser, and matching transactions by their contents during undo could remove manually entered rows.

# Phase 2B · Synthesis against original masters

One reviewer, two independent exports of the Grain Belt sign. A1 was authored with Three.js and A2 with Blender. Both loaded sides were checked against their assigned paths. The other side in each pair was C3.

Trial | Sign | Start distance (m) | Master | Vote
--- | --- | --- | --- | ---
1 | A1 | 200 | A | Indistinguishable
2 | A2 | 200 | A | Indistinguishable
3 | A2 | 50 | A | Indistinguishable
4 | A1 | 50 | B | Indistinguishable
5 | A1 | 10 | B | Indistinguishable
6 | A2 | 10 | B | Indistinguishable

Trial 1 recorded “Although B does look better at night.” B was C3. Preserve the tie and the lighting preference separately. The free camera allowed inspection outside the initial distances. The votes do not establish identical renders or test transitions.

At 200 m A1 went from 11,244,361 triangles and 235 draws to 9,899 and 6. A2 went from 15,058,718 and 4,921 to 9,896 and 6. At 10 m the files still contain 1,005,022 and 697,489 triangles respectively. See C3's report for the benchmark conditions and limits.

Use the C3 snapshot unchanged for transfer before tuning. The current implementation selects its geometry path for the entire scene if any material declares a non-opaque alpha mode. Record this choice and cost on mixed assets. Test partitioning separately.

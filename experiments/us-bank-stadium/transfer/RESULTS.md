# Frozen C3 transfer · first stadium masters

The original A/B review order is preserved. Before compilation every C3 module and package manifest matched the Grain Belt baseline SHA-256 list. Each input was checked again after compilation. No tuning, partitioning or author intervention.

| Stadium | Preset | GLB MB | Placed triangles | Viewer draws | Warnings |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | Master | 13.61 | 2,557,319 | 225 | 7 |
| A | 200 m | 6.91 | 1,036,207 | 75 | 3 |
| A | 50 m | 8.90 | 2,431,213 | 86 | 3 |
| A | 10 m | 10.27 | 2,539,443 | 87 | 3 |
| B | Master | 29.74 | 3,424,201 | 133 | 17 |
| B | 200 m | 18.84 | 1,210,381 | 54 | 7 |
| B | 50 m | 19.56 | 2,609,249 | 54 | 7 |
| B | 10 m | 22.88 | 3,414,445 | 54 | 7 |

GLB sizes use decimal MB. Placed triangles count instances once per placement. Viewer draws come from the fit camera and include additional double-sided passes. The distances are compiler inputs. The Chrome check loaded each candidate at fit and submitted day and night frames. All six had zero glTF validation errors. All warnings concern runtime tangent generation. No visual verdict or device performance benchmark yet.

Both masters contain BLEND materials. Frozen C3 chooses the geometry path for the whole asset in that case. It cannot select independent detail levels for different parts. Leave this baseline intact for comparison with later work.

Compiler JSON and GLBs are in out/. Run node transfer/check.mjs from the stadium directory for validation and the browser smoke test. The original masters are identified by masters.sha256.

# Iteration 04 — prioritize residential diversity

Baseline 5e06ddb57740e15784f46bcc0ed1cb840e051156; candidate b9313c9e25c846c9b02d067194b0316b7f087789. User priority: replace repeated houses before other expansion. Worktree and shared flock on Technobot. Candidate inherits previous unpromoted indexed residential code. No legacy-region edits, placement, footprint, road, resident, freight or terrain changes intended.

## Implementation
18 new authored massing recipes; 34 total exact coordinate geometry signatures (not a claim of independently reviewed silhouette distinctness). Four recipes per settlement region, six for west. Examples: jettied upper storey, narrow bell gable, A-frame, crosswing, rounded roof, stepped towers and watch house. Secondary mass front faces use side/window texture instead of a duplicate front door. Existing paper atlas and chunk mesh batching retained. Deterministic two-nearest neighbour graph colouring prioritizes saturation, conflicts, region-wide usage balance and distance. No colour/rotation-only variants counted. No independent contact-sheet review of all types; some roof profiles are extruded barrel shapes, not true domes. Legacy houses remain unchanged.

## Assignment audit
The actual prior main plan (185 living houses) is used for initial deterministic audit. Nearest neighbour defined within region, directed pairs. Previous 16-type candidate: 15/185; new candidate: 0/185. These are exact assigned IDs, not visual similarity scores.

| Region | Homes | Assigned recipe count | Nearest same recipe | Largest share |
|---|---:|---:|---:|---:|
| central | 33 | 2 → 4 | 2 → 0 | 27.3% |
| port | 18 | 2 → 4 | 3 → 0 | 27.8% |
| west | 60 | 2 → 6 | 3 → 0 | 16.7% |
| desert-gate | 15 | 2 → 4 | 1 → 0 | 26.7% |
| southeast | 24 | 2 → 4 | 1 → 0 | 25.0% |
| north | 14 | 2 → 4 | 1 → 0 | 28.6% |
| south | 10 | 2 → 4 | 3 → 0 | 30.0% |
| pilgrim | 11 | 2 → 4 | 1 → 0 | 27.3% |

49 unit tests passed; 98 JS modules and 372 import edges passed static checks. Exact footprint and face nondegeneracy tests passed. 

## Matched rendering

SwiftShader, 960×540 DPR 1, seed 12345, baseline then candidate, 10 samples per shot. Submission plus gl.finish, not actual GPU FPS.

| Shot | P50 ms | P95 ms | Draw P50 | Triangle P50 |
|---|---:|---:|---:|---:|
| overview | 122.05 → 100.60 | 163.80 → 137.50 | 8528 → 8528 | 1.65181e+06 → 1.65559e+06 |
| port | 40.25 → 42.40 | 66.40 → 136.60 | 3354.5 → 3484 | 945747 → 949063 |
| west | 23.30 → 26.70 | 30.90 → 47.50 | 955 → 955 | 511648 → 512520 |

Console/request errors: baseline 0/0; candidate 0/0. 
Independent plan audit: {
  "parcels": 315,
  "residents": 555,
  "terrainViolations": [],
  "parcelOverlaps": [],
  "invalidFieldShapes": [],
  "invalidFieldExtensions": [],
  "invalidResidentReferences": [],
  "sampledOtherNewBuildingCrossings": []
}

Matched actual plan byte equality: True.

## Visual comparison (implementation-side review)
Matched actual overview and port captures inspected. Overview changes are subtle at book scale; port living-house rooftops and heights are more varied, but the legacy dark-roof canal blocks remain repeated and the street geometry is unchanged. This is not independent acceptance. The candidate needs closer roof/detail inspection and legacy architecture work before the repeat problem is considered solved.

Eight-region close-up capture set remains incomplete.

## Status and next
Candidate is isolated, not promoted to main: real GPU render node unreadable, full tour/720p/1080p and independent region/legacy visual evaluation remain open. Continue with prior candidate plus the new residential recipes, eliminate conspicuous geometry/texture repeats and test legacy housing; do not count exact geometry signatures as independent 9/10 assessment. No completion claim.

- overview: [baseline](iteration-04-base-overview.jpg) / [candidate](iteration-04-candidate-overview.jpg)
- port: [baseline](iteration-04-base-port.jpg) / [candidate](iteration-04-candidate-port.jpg)
- west: [baseline](iteration-04-base-west.jpg) / [candidate](iteration-04-candidate-west.jpg)

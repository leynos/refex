/**
Compiled examples for the structural-requirements section of the user guide.
The compiler-fixture runner and package check build this module; nothing
imports it at runtime.
*/
let exact: Refex.IO.t<int, AppError.t> =
  Workflow.diagnosed()->Refex.Fx.provide({
    "clock": {Clock.now: () => 42},
    "log": {Log.write: _ => ()},
  })

let wider: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
  "region": "eu-west",
})

let projected: Refex.IO.t<int, AppError.t> = StructuralProjection.run()->Refex.Fx.provide({
  clock: {Clock.now: () => 42},
  log: {Log.write: _ => ()},
  revision: 1,
})

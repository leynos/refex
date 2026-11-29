/**
Provides the composed workflow, projection, and user-guide examples with
concrete services.
*/
let io: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
  "extra": 1,
})

let projected: Refex.IO.t<int, string> = Projection.projected->Refex.Fx.provide({
  small: {count: 7},
  label: "extra",
})

let exact: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
})

let wider: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
  "region": "eu-west",
})

let structuralProjected: Refex.IO.t<
  int,
  AppError.t,
> = StructuralProjection.run()->Refex.Fx.provide({
  clock: {Clock.now: () => 42},
  log: {Log.write: _ => ()},
  revision: 1,
})

/** Accepts an environment with an unrelated extra capability. */
let io: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
  "extra": 1,
})

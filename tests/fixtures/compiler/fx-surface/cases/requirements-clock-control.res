/** Pair: a missing clock capability is rejected at the provide argument. */
let io: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  "log": {Log.write: _ => ()},
})

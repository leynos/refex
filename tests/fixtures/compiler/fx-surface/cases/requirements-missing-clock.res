/** Pair: a missing clock capability is rejected at the provide argument. */
let io: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  // The clock capability is deliberately absent.
  "log": {Log.write: _ => ()},
})

/** Pair: a missing log capability is rejected at the provide argument. */
let io: Refex.IO.t<int, AppError.t> = Workflow.diagnosed()->Refex.Fx.provide({
  "clock": {Clock.now: () => 42},
  // The log capability is deliberately absent.
})

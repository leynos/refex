/** Pair: an incomplete projection is rejected at the projection. */
let run = () =>
  Workflow.diagnosed()->Refex.Fx.contramapEnvironment((state: StructuralProjection.application) =>
    {
      // The log capability is deliberately absent.
      "clock": state.clock,
    }
  )

let io: Refex.IO.t<int, AppError.t> = run()->Refex.Fx.provide({
  clock: {Clock.now: () => 42},
  log: {Log.write: _ => ()},
  revision: 1,
})

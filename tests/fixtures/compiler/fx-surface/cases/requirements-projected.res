/** Projects a named application state onto the workflow requirement. */
let io: Refex.IO.t<int, AppError.t> = StructuralProjection.run()->Refex.Fx.provide({
  clock: {Clock.now: () => 42},
  log: {Log.write: _ => ()},
  revision: 1,
})

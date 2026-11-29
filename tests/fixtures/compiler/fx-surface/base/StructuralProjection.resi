/** Named application state projected to the workflow's capability object. */
type application = {
  clock: Clock.service,
  log: Log.service,
  revision: int,
}

let run: unit => Refex.Fx.t<int, AppError.t, application>

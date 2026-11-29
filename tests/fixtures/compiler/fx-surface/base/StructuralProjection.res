/** Named application state projected to the workflow's capability object. */
type application = {
  clock: Clock.service,
  log: Log.service,
  revision: int,
}

let run = () =>
  Workflow.diagnosed()->Refex.Fx.contramapEnvironment((state: application) =>
    {
      "clock": state.clock,
      "log": state.log,
    }
  )

/** Pair: an unresolved Fx is rejected at an IO-only composition boundary. */
let _environment = {"clock": {Clock.now: () => 42}, "log": {Log.write: _ => ()}}

let pipeline = Workflow.diagnosed()->Refex.Fx.provide(_environment)

let io: Refex.IO.t<int, AppError.t> = Refex.IO.flatMap(pipeline, value => Refex.IO.succeed(value))

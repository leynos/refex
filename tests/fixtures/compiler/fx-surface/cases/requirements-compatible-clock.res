/** Pair: conflicting clock services are rejected at composition. */
let workflow = () => Clock.now()->Refex.Fx.flatMap(_ => Clock.now())

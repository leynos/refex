/** Deliberately incompatible clock service that collides on the "clock" key. */
type service = {tick: unit => int}
let now = () => Refex.Fx.access(environment => environment["clock"].tick())

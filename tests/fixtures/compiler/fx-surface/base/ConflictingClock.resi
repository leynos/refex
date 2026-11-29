/** Deliberately incompatible clock service that collides on the "clock" key. */
type service = {tick: unit => int}
let now: unit => Refex.Fx.t<int, 'e, {.."clock": service}>

export function greet(user) {
  // style-check keep: built once; inlined, the label would be rebuilt.
  const label = `${user.first} ${user.last}`;
  return `Hello, ${label}.`;
}

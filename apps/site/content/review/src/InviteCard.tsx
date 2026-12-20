export function InviteCard() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
      <h2>Invite your team</h2>
      <input type="email" placeholder="Email" />
      <button style={{ background: '#2563eb', color: 'white' }}>Send invite</button>
    </div>
  );
}

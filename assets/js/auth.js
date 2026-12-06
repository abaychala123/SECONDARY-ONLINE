/* auth.js — login / logout / route guard */
const Auth = {
  async session() {
    const { data } = await db.auth.getSession();
    return data.session;
  },

  async profile(user) {
    const { data } = await db.from('profiles').select('*').eq('id', user.id).maybeSingle();
    return data || { id: user.id, email: user.email, full_name: user.email, role: 'student' };
  },

  async login(email, password) {
    return db.auth.signInWithPassword({ email, password });
  },

  async signup(email, password, fullName) {
    return db.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  },

  async logout() {
    await db.auth.signOut();
    location.href = 'index.html';
  },

  /** Redirects to login if signed out. Pass allowed roles to restrict a page. Returns the profile. */
  async guard(roles) {
    const s = await this.session();
    if (!s) { location.href = 'index.html'; return null; }
    const p = await this.profile(s.user);
    if (roles && !roles.includes(p.role)) { location.href = 'dashboard.html'; return null; }
    return p;
  },
};

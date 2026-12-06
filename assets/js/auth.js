/* auth.js — login / logout / role-based page access */
const ALL = ['admin', 'teacher', 'student', 'parent'];

const Auth = {
  /* Which roles may open which page. This is the single place to change page access. */
  ACCESS: {
    'dashboard.html': ALL,
    'announcements.html': ALL,
    'messages.html': ALL,
    'timetable.html': ALL,
    'results.html': ALL,
    'attendance.html': ALL,

    'users.html': ['admin'],
    'teachers.html': ['admin'],
    'finance.html': ['admin'],

    'students.html': ['admin', 'teacher'],
    'parents.html': ['admin', 'teacher'],
    'classes.html': ['admin', 'teacher'],
    'subjects.html': ['admin', 'teacher'],
    'quizzes.html': ['admin', 'teacher'],

    'lessons.html': ['admin', 'teacher', 'student'],
    'materials.html': ['admin', 'teacher', 'student'],
    'assignments.html': ['admin', 'teacher', 'student'],
    'library.html': ['admin', 'teacher', 'student'],
    'take-quiz.html': ['admin', 'teacher', 'student'],
  },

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
    try { sessionStorage.removeItem('viewAs'); } catch (e) {}
    await db.auth.signOut();
    location.href = 'index.html';
  },

  /**
   * Redirects to login if signed out, and to the dashboard if the user's role
   * may not open this page. Returns the profile.
   *  - p.realRole : the role stored in the database
   *  - p.role     : the role the UI is using (an admin can "view as" another role)
   */
  async guard() {
    const s = await this.session();
    if (!s) { location.href = 'index.html'; return null; }
    const p = await this.profile(s.user);
    p.realRole = p.role;
    if (p.role === 'admin') {
      let v = null;
      try { v = sessionStorage.getItem('viewAs'); } catch (e) {}
      if (['teacher', 'student', 'parent'].includes(v)) p.role = v;
    }
    const page = location.pathname.split('/').pop() || 'index.html';
    const allowed = this.ACCESS[page];
    if (allowed && !allowed.includes(p.role)) { location.href = 'dashboard.html'; return null; }
    return p;
  },
};
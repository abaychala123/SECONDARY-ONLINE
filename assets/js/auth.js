
/* auth.js — login / logout / role-based page access */

const ALL = ['admin', 'teacher', 'student', 'parent'];

const Auth = {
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

  // Get current session
  async session() {
    const { data, error } = await db.auth.getSession();

    if (error) {
      console.error('Session error:', error);
      throw error;
    }

    return data.session;
  },

  // Get the user's profile and actual role
  async profile(user) {
    const { data, error } = await db
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', user.id)
      .maybeSingle();

   if (error) {
  console.error('Profile error message:', error.message);
  console.error('Profile error code:', error.code);
  console.error('Profile error details:', error.details);
  console.error('Profile error hint:', error.hint);
  throw error;
}

    if (!data) {
      throw new Error(
        'Profile not found. Please check the public.profiles table.'
      );
    }

    if (!ALL.includes(data.role)) {
      throw new Error('Invalid account role: ' + data.role);
    }

    console.log('User profile:', data);

    return {
      ...data,
      email: data.email || user.email
    };
  },

  // Login
  async login(email, password) {
    return db.auth.signInWithPassword({
      email,
      password
    });
  },

  // Signup
  async signup(email, password, fullName) {
    return db.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });
  },

  // Logout
  async logout() {
    try {
      sessionStorage.removeItem('viewAs');
    } catch (e) {
      console.error(e);
    }

    await db.auth.signOut();
    location.href = 'index.html';
  },

  // Protect pages based on role
  async guard() {
    const s = await this.session();

    if (!s) {
      location.href = 'index.html';
      return null;
    }

    const p = await this.profile(s.user);

    // Save the real database role
    p.realRole = p.role;

    // Admin can view other portals
    if (p.realRole === 'admin') {
      let view = null;

      try {
        view = sessionStorage.getItem('viewAs');
      } catch (e) {
        console.error(e);
      }

      if (['teacher', 'student', 'parent'].includes(view)) {
        p.role = view;
      }
    }

    const page =
      location.pathname.split('/').pop() || 'index.html';

    const allowed = this.ACCESS[page];

    if (allowed && !allowed.includes(p.role)) {
      location.href = 'dashboard.html';
      return null;
    }

    return p;
  }
};

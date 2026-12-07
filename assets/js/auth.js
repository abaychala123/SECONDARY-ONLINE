
/* =========================================================
   auth.js
   Authentication, login, logout and role-based page access
   ========================================================= */

const ALL = ['admin', 'teacher', 'student', 'parent'];

const Auth = {

    ACCESS: {

        // All authenticated users
        'dashboard.html': ALL,
        'announcements.html': ALL,
        'messages.html': ALL,
        'timetable.html': ALL,
        'results.html': ALL,
        'attendance.html': ALL,

        // Administrator only
        'users.html': ['admin'],
        'admin-dashboard.html': ['admin'],
        'finance.html': ['admin'],

        // Administrator and teacher
        'teachers.html': ['admin', 'teacher'],
        'students.html': ['admin', 'teacher'],
        'parents.html': ['admin', 'teacher'],
        'classes.html': ['admin', 'teacher'],
        'subjects.html': ['admin', 'teacher'],
        'quizzes.html': ['admin', 'teacher'],
        'upload-materials.html': ['admin', 'teacher'],
        'upload-quiz.html': ['admin', 'teacher'],
        'teacher-dashboard.html': ['admin', 'teacher'],

        // Learning pages
        'lessons.html': ['admin', 'teacher', 'student'],
        'materials.html': ['admin', 'teacher', 'student'],
        'assignments.html': ['admin', 'teacher', 'student'],
        'library.html': ['admin', 'teacher', 'student'],
        'take-quiz.html': ['admin', 'teacher', 'student'],
        'student-dashboard.html': ['admin', 'student'],

        // Quiz results
        'quiz-results.html': ['admin', 'teacher', 'student'],

        // Parent pages
        'parent-dashboard.html': ['admin', 'parent']

    },

    // ================================================
    // GET SESSION
    // ================================================

    async session() {

        const { data, error } = await db.auth.getSession();

        if (error) {
            console.error('Session error:', error);
            throw error;
        }

        return data.session;

    },

    // ================================================
    // GET USER PROFILE
    // ================================================

    async profile(user) {

        const { data, error } = await db
            .from('profiles')
            .select('id, email, full_name, role')
            .eq('id', user.id)
            .maybeSingle();

        if (error) {

            console.error('Profile error:', error.message);
            console.error('Profile code:', error.code);
            console.error('Profile details:', error.details);

            throw error;

        }

        if (!data) {

            throw new Error(
                'Profile not found. Check the public.profiles table.'
            );

        }

        if (!ALL.includes(data.role)) {

            throw new Error('Invalid account role: ' + data.role);

        }

        return {

            ...data,

            email: data.email || user.email

        };

    },

    // ================================================
    // LOGIN
    // ================================================

    async login(email, password) {

        const { data, error } = await db.auth.signInWithPassword({

            email: email.trim(),

            password: password

        });

        if (error) {

            console.error('Login error:', error.message);

        }

        return { data, error };

    },

    // ================================================
    // REGISTER
    // New accounts become students by default.
    // Parent registration can explicitly request parent.
    // ================================================

    async signup(email, password, fullName, role = 'student') {

        if (!['student', 'parent'].includes(role)) {

            return {

                data: null,

                error: new Error(
                    'Only student and parent self-registration is allowed.'
                )

            };

        }

        return await db.auth.signUp({

            email: email.trim(),

            password: password,

            options: {

                data: {

                    full_name: fullName,

                    role: role

                }

            }

        });

    },

    // ================================================
    // LOGOUT
    // ================================================

    async logout() {

        try {

            sessionStorage.removeItem('viewAs');

        } catch (e) {

            console.error(e);

        }

        const { error } = await db.auth.signOut();

        if (error) {

            console.error('Logout error:', error);

            throw error;

        }

        location.href = 'index.html';

    },

    // ================================================
    // ROLE-BASED PAGE PROTECTION
    // ================================================

    async guard() {

        const s = await this.session();

        if (!s) {

            location.href = 'index.html';

            return null;

        }

        const p = await this.profile(s.user);

        // Preserve actual database role
        p.realRole = p.role;

        // Admin can switch portal views
        if (p.realRole === 'admin') {

            let view = null;

            try {

                view = sessionStorage.getItem('viewAs');

            } catch (e) {

                console.error(e);

            }

            if (
                ['teacher', 'student', 'parent'].includes(view)
            ) {

                p.role = view;

            }

        }

        const page =
            location.pathname.split('/').pop() || 'index.html';

        const allowed = this.ACCESS[page];

        if (allowed && !allowed.includes(p.role)) {

            alert('You are not authorized to access this page.');

            location.href = 'dashboard.html';

            return null;

        }

        return p;

    }

};

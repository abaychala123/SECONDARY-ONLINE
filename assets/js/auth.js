
/* =========================================================
   auth.js
   Authentication, login, logout, role and payment protection
   ========================================================= */

const ALL = ['admin', 'teacher', 'student', 'parent'];

const Auth = {

    ACCESS: {

        // Pages available to all authenticated users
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
        'admin-payments.html': ['admin'],

        // Administrator and teacher
        'teachers.html': ['admin', 'teacher'],
        'students.html': ['admin', 'teacher'],
        'parents.html': ['admin', 'teacher'],
        'classes.html': ['admin', 'teacher'],
        'subjects.html': ['admin', 'teacher'],
        'quizzes.html': ['admin', 'teacher', 'student'],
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

        // Payment page
        'registration-payment.html': ['admin', 'student'],

        // Quiz results
        'quiz-results.html': ['admin', 'teacher', 'student'],
        'quiz-review.html': ['admin', 'teacher', 'student'],

        // Parent pages
        'parent-dashboard.html': ['admin', 'parent']
    },

    // GET SESSION
    async session() {

        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        return data.session;
    },

    // GET USER PROFILE
    async profile(user) {

        const { data, error } = await db
            .from('profiles')
            .select('id, email, full_name, role')
            .eq('id', user.id)
            .maybeSingle();

        if (error) {
            console.error('Profile error:', error);
            throw error;
        }

        if (!data) {
            throw new Error(
                'Profile not found. Check the public.profiles table.'
            );
        }

        const role = String(data.role || '')
            .trim()
            .toLowerCase();

        if (!ALL.includes(role)) {
            throw new Error('Invalid account role: ' + role);
        }

        return {
            ...data,
            role: role,
            email: data.email || user.email
        };
    },

    // CHECK WHETHER STUDENT PAYMENT IS APPROVED
    async isPaymentApproved(userId) {

        const { data, error } = await db
            .from('registration_payments')
            .select('id')
            .eq('user_id', userId)
            .eq('status', 'paid')
            .limit(1);

        if (error) {
            console.error('Payment status error:', error);
            throw new Error(
                'Could not check payment approval. Please try again.'
            );
        }

        return Array.isArray(data) && data.length > 0;
    },

    // LOGIN
    async login(email, password) {

        return await db.auth.signInWithPassword({
            email: email.trim(),
            password: password
        });
    },

    // REGISTER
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

    // LOGOUT
    async logout() {

        sessionStorage.removeItem('viewAs');

        const { error } = await db.auth.signOut();

        if (error) throw error;

        location.replace('index.html');
    },

    // GET DASHBOARD BY ROLE
    dashboard(role) {

        const pages = {
            admin: 'admin-dashboard.html',
            teacher: 'teacher-dashboard.html',
            student: 'student-dashboard.html',
            parent: 'parent-dashboard.html'
        };

        return pages[role] || 'index.html';
    },

    // ROLE AND PAYMENT PAGE PROTECTION
    async guard() {

        const s = await this.session();

        if (!s) {
            location.replace('index.html');
            return null;
        }

        const p = await this.profile(s.user);

        // Always use the actual database role
        const actualRole = p.role;

        const page =
            location.pathname.split('/').pop() || 'index.html';

        // STUDENT PAYMENT CHECK
        // Students cannot access other protected pages
        // until an administrator approves their payment.
        if (
            actualRole === 'student' &&
            page !== 'registration-payment.html'
        ) {

            const approved = await this.isPaymentApproved(s.user.id);

            if (!approved) {
                location.replace('registration-payment.html');
                return null;
            }
        }

        // CHECK PAGE PERMISSIONS
        const allowed = this.ACCESS[page];

        if (allowed && !allowed.includes(actualRole)) {

            alert('Access denied. Your account does not have permission.');

            location.replace(this.dashboard(actualRole));

            return null;
        }

        p.realRole = actualRole;

        return p;
    }
};

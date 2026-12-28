import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text', placeholder: 'user@example.com' },
        password: { label: 'Password', type: 'password' },
        loginType: { label: 'Login Type', type: 'text' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase() ?? '';
        const password = credentials?.password ?? '';
        const loginType = credentials?.loginType;

        if (!email || !password) {
          throw new Error('MISSING_CREDENTIALS');
        }

        if (!EMAIL_REGEX.test(email)) {
          throw new Error('INVALID_EMAIL');
        }

        try {
          // Admin-only login flow
          if (loginType === 'admin') {
            const adminUser = await prisma.adminUser.findFirst({
              where: { email: { equals: email, mode: 'insensitive' } },
            });

            if (!adminUser) {
              throw new Error('USER_NOT_FOUND');
            }

            const isValid = await bcrypt.compare(password, adminUser.password);
            if (!isValid) {
              throw new Error('WRONG_PASSWORD');
            }

            return { id: adminUser.id, email: adminUser.email, role: 'admin' };
          }

          // Regular user login flow
          const user = await prisma.user.findFirst({
            where: { email: { equals: email, mode: 'insensitive' } },
          });

          if (user) {
            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
              throw new Error('WRONG_PASSWORD');
            }
            return { id: user.id, email: user.email, role: 'user' };
          }

          // If loginType is not explicitly 'user', also allow admin login fallback
          if (loginType !== 'user') {
            const adminUser = await prisma.adminUser.findFirst({
              where: { email: { equals: email, mode: 'insensitive' } },
            });

            if (adminUser) {
              const isValid = await bcrypt.compare(password, adminUser.password);
              if (!isValid) {
                throw new Error('WRONG_PASSWORD');
              }
              return { id: adminUser.id, email: adminUser.email, role: 'admin' };
            }
          }

          throw new Error('USER_NOT_FOUND');
        } catch (error: any) {
          const knownErrors = new Set([
            'MISSING_CREDENTIALS',
            'INVALID_EMAIL',
            'USER_NOT_FOUND',
            'WRONG_PASSWORD',
          ]);

          if (knownErrors.has(error?.message)) {
            throw error;
          }

          console.error('[NextAuth authorize error]:', error);
          throw new Error('DATABASE_ERROR');
        }
      },
    }),
  ],
  secret:
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    'hrilosopah-fallback-secret-production-key-2026',
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: '/en/admin/login',
    error: '/en/admin/login',
  },
};

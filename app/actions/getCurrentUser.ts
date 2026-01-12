import { getServerSession } from "next-auth/next";
import { prisma } from "@/lib/prisma";
import { SafeUser } from "@/types";
import { authOptions } from "@/lib/authOptions";

export default async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return null;
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        image: true,
        createdAt: true,
        emailVerified: true,
      },
    });

    if (!currentUser) {
      return null;
    }

    return {
      ...currentUser,
    };
  } catch (error) {
    console.error("Error in getCurrentUser:", error);
    return null;
  }
}

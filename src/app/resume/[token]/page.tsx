import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ResumeGapLauncher } from "@/components/resume/resume-gap-launcher";

interface ResumeTokenPageProps {
  params: Promise<{ token: string }>;
}

export default async function ResumeTokenPage({
  params,
}: ResumeTokenPageProps) {
  const { token } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center">
        <CardHeader>
          <CardTitle>База данных не настроена</CardTitle>
          <CardDescription>
            Подключите Neon PostgreSQL в .env, чтобы открывать персональные
            ссылки конструктора резюме.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              <span>На дашборд</span>
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const prisma = getPrisma();
  const record = await prisma.resumeGapToken.findUnique({
    where: { shortCode: token },
  });

  if (!record) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center">
        <CardHeader>
          <CardTitle>Ссылка не найдена или устарела</CardTitle>
          <CardDescription>
            Персональный токен «{token}» отсутствует в базе. Запросите новую
            ссылку в конструкторе резюме или настройте тренировку вручную.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-3">
          <Link href="/">
            <Button variant="outline">На дашборд</Button>
          </Link>
          <Link href="/trainer/interview">
            <Button>Перейти к собеседованиям</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(
    /^@/,
    ""
  );
  const telegramUrl = botUsername
    ? `https://t.me/${botUsername}?start=gap_${record.shortCode}`
    : null;

  return (
    <ResumeGapLauncher
      jobTitle={record.jobTitle}
      matchPercentage={record.matchPercentage}
      missingSkills={record.missingSkills}
      jobDescription={record.jobDescription}
      telegramUrl={telegramUrl}
    />
  );
}

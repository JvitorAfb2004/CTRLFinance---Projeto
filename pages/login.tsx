import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Input } from "@heroui/input";
import { Button } from "@heroui/button";
import { Tabs, Tab } from "@heroui/tabs";
import { Alert } from "@heroui/alert";
import { Eye, EyeSlash, Google, Lock, Sms } from "iconsax-react";

import DefaultLayout from "@/layouts/default";
import { useAuth } from "@/contexts/auth-context";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login, register, loginWithGoogle, resetPassword } =
    useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  useEffect(() => {
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setGoogleLoading(false);
  }, [mode]);

  const handleSubmit = async () => {
    setError("");
    setNotice("");

    if (!email || !password) {
      setError("Preencha email e senha.");

      return;
    }

    if (password.length < 6) {
      setError("A senha precisa ter no mínimo 6 caracteres.");

      return;
    }

    if (mode === "register" && password !== confirmPassword) {
      setError("As senhas não conferem.");

      return;
    }

    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      router.replace("/dashboard");
    } catch (err) {
      setError("Falha na autenticação. Verifique seus dados.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setNotice("");
    setGoogleLoading(true);

    try {
      await loginWithGoogle();
      router.replace("/dashboard");
    } catch (err) {
      setError("Não foi possível entrar com Google.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");

    if (!email) {
      setError("Informe seu email para recuperar a senha.");

      return;
    }

    try {
      await resetPassword(email);
      setNotice("Enviamos um link de recuperação para seu email.");
    } catch (err) {
      setError("Não foi possível enviar o email de recuperação.");
    }
  };

  return (
    <DefaultLayout>
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 pt-6">
        <div className="text-center">
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">
            Acesse seu controle mensal
          </h1>
          <p className="mt-3 text-base text-default-600">
            Entradas, saídas e saldo em um único lugar.
          </p>
        </div>

        <Card className="w-full max-w-md border border-default-200 shadow-none">
          <CardHeader className="flex flex-col gap-3 pb-0">
            <Tabs
              aria-label="Acesso"
              classNames={{
                tabList: "bg-default-100",
                cursor: "bg-foreground",
                tab: "text-default-500 data-[selected=true]:text-white",
                tabContent: "group-data-[selected=true]:text-white",
              }}
              selectedKey={mode}
              variant="solid"
              onSelectionChange={(key) => setMode(key as Mode)}
            >
              <Tab key="login" title="Entrar" />
              <Tab key="register" title="Criar conta" />
            </Tabs>
          </CardHeader>
          <CardBody className="gap-4">
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                handleSubmit();
              }}
            >
              {error ? <Alert color="danger">{error}</Alert> : null}
              {notice ? <Alert color="success">{notice}</Alert> : null}
              <Input
                isRequired
                label="Email"
                placeholder="voce@empresa.com"
                startContent={<Sms size={16} />}
                type="email"
                value={email}
                onValueChange={setEmail}
              />
              <Input
                isRequired
                endContent={
                  <button
                    aria-label="Alternar visibilidade da senha"
                    className="text-default-500"
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <EyeSlash size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                }
                label="Senha"
                placeholder="••••••••"
                startContent={<Lock size={16} />}
                type={showPassword ? "text" : "password"}
                value={password}
                onValueChange={setPassword}
              />
              {mode === "register" ? (
                <Input
                  isRequired
                  endContent={
                    <button
                      aria-label="Alternar visibilidade da confirmação"
                      className="text-default-500"
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                    {showConfirmPassword ? (
                      <EyeSlash size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                    </button>
                  }
                  label="Confirmar senha"
                  placeholder="••••••••"
                  startContent={<Lock size={16} />}
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onValueChange={setConfirmPassword}
                />
              ) : null}
              <Button
                className="bg-foreground text-background"
                isLoading={submitting}
                radius="full"
                type="submit"
              >
                {mode === "login" ? "Entrar" : "Criar conta"}
              </Button>
              {mode === "login" ? (
                <Button
                  className="justify-start px-0 text-sm text-default-500"
                  radius="full"
                  type="button"
                  variant="light"
                  onPress={handlePasswordReset}
                >
                  Esqueci minha senha
                </Button>
              ) : null}
              <Button
                isLoading={googleLoading}
                radius="full"
                startContent={<Google size={16} />}
                type="button"
                variant="bordered"
                onPress={handleGoogleLogin}
              >
                Entrar com Google
              </Button>
            </form>
          </CardBody>
        </Card>
      </section>
    </DefaultLayout>
  );
}

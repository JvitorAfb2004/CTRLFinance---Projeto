import Image from "next/image";
import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import { Accordion, AccordionItem } from "@heroui/accordion";
import {
  Card as CardIcon,
  MagicStar,
  ShieldTick,
  TaskSquare,
  TrendDown,
  TrendUp,
} from "iconsax-react";

import LandingLayout from "@/layouts/landing";

export default function IndexPage() {
  return (
    <LandingLayout>
      <section className="relative grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="absolute -left-24 top-10 h-40 w-40 rounded-full bg-default-100 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-40 w-40 rounded-full bg-default-100 blur-3xl" />

        <div className="relative flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Image
              alt="CTRL Finance"
              height={40}
              src="/logo-sem-fundo.png"
              width={40}
            />
            <span className="text-sm font-semibold tracking-tight">
              CTRL Finance
            </span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-default-200 bg-content1 px-4 py-2 text-xs text-default-500">
            <MagicStar size={14} />
            Controle financeiro gratuito e sem anúncios
          </div>
          <h1 className="text-4xl font-black tracking-tight md:text-6xl">
            A clareza do seu mês financeiro, do seu jeito.
          </h1>
          <p className="text-base text-default-600 md:text-lg">
            Organize entradas, saídas e cartão em minutos. Visualize o saldo
            real e ajuste o mês antes do susto.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              as={NextLink}
              className="bg-foreground text-background"
              href="/login"
              radius="full"
            >
              Começar grátis
            </Button>
            <Button
              as={NextLink}
              href="/login"
              radius="full"
              variant="bordered"
            >
              Acessar o app
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-default-200 bg-content1 px-4 py-3">
              <p className="text-xs text-default-500">Usuários ativos</p>
              <p className="text-lg font-semibold">100</p>
            </div>
            <div className="rounded-2xl border border-default-200 bg-content1 px-4 py-3">
              <p className="text-xs text-default-500">R$ organizados</p>
              <p className="text-lg font-semibold">620k</p>
            </div>
            <div className="rounded-2xl border border-default-200 bg-content1 px-4 py-3">
              <p className="text-xs text-default-500">Satisfação</p>
              <p className="text-lg font-semibold">4,9 ★</p>
            </div>
          </div>
          <div className="grid gap-3 text-sm text-default-500">
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Seu mês organizado em blocos claros.
            </div>
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Dados protegidos com autenticação.
            </div>
          </div>
        </div>

        <div className="relative grid gap-4 sm:grid-cols-2">
          <div className="rounded-[32px] border border-default-200 bg-content1 p-6 sm:row-span-2">
            <div className="flex items-center justify-between text-xs text-default-500">
              <span>Resumo rápido</span>
              <span>Janeiro</span>
            </div>
            <div className="mt-4 grid gap-3">
              <div className="rounded-2xl border border-default-200 bg-content1 p-4">
                <p className="text-xs text-default-500">Saldo previsto</p>
                <p className="text-2xl font-semibold text-emerald-600">
                  R$ 2.450,00
                </p>
              </div>
              <div className="grid gap-3">
                <div className="rounded-2xl border border-default-200 bg-content1 p-4">
                  <p className="text-xs text-default-500">Entradas</p>
                  <p className="text-lg font-semibold text-emerald-600">
                    R$ 6.800,00
                  </p>
                </div>
                <div className="rounded-2xl border border-default-200 bg-content1 p-4">
                  <p className="text-xs text-default-500">Saídas + Cartão</p>
                  <p className="text-lg font-semibold text-rose-600">
                    R$ 4.350,00
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 h-2 w-full rounded-full bg-default-100">
              <div className="h-2 w-2/3 rounded-full bg-foreground" />
            </div>
          </div>
          <div className="rounded-2xl border border-default-200 bg-content1 p-4">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <TrendUp size={16} />
              </div>
              <span className="text-xs text-default-400">Entradas em dia</span>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-lg font-semibold text-emerald-600">72%</p>
              <span className="text-xs text-default-500">9 de 12</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-emerald-50">
              <div className="h-2 w-[72%] rounded-full bg-emerald-600" />
            </div>
          </div>
          <div className="rounded-2xl border border-default-200 bg-content1 p-4">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-default-100 text-foreground">
                <CardIcon size={16} />
              </div>
              <span className="text-xs text-default-400">
                Cartão controlado
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-lg font-semibold text-foreground">OK</p>
              <span className="text-xs text-default-500">0 atrasos</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-default-100">
              <div className="h-2 w-full rounded-full bg-foreground" />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="border border-default-200 bg-content1/80 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-default-100 text-foreground">
              <TaskSquare size={18} />
            </div>
            <h3 className="text-xl font-semibold">Cadastre seu mês</h3>
            <p className="text-sm text-default-600">
              Defina entradas, saídas e compras no cartão em poucos cliques.
            </p>
          </CardBody>
        </Card>
        <Card className="border border-default-200 bg-content1/80 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-default-100 text-foreground">
              <TrendUp size={18} />
            </div>
            <h3 className="text-xl font-semibold">Acompanhe o saldo</h3>
            <p className="text-sm text-default-600">
              Veja o previsto e o realizado para tomar decisões rápidas.
            </p>
          </CardBody>
        </Card>
        <Card className="border border-default-200 bg-content1/80 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-default-100 text-foreground">
              <TrendDown size={18} />
            </div>
            <h3 className="text-xl font-semibold">Relatórios claros</h3>
            <p className="text-sm text-default-600">
              Comparativos mensais e categorias para entender o seu padrão.
            </p>
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr]">
        <Card className="border border-default-200 bg-content1 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <TrendUp size={20} />
            </div>
            <h3 className="text-xl font-semibold">Entradas</h3>
            <p className="text-sm text-default-600">
              Registre salário, freelas e outras receitas com datas e status.
            </p>
          </CardBody>
        </Card>
        <Card className="border border-default-200 bg-content1 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <TrendDown size={20} />
            </div>
            <h3 className="text-xl font-semibold">Saídas</h3>
            <p className="text-sm text-default-600">
              Controle contas fixas e variáveis sem perder prazos.
            </p>
          </CardBody>
        </Card>
        <Card className="border border-default-200 bg-content1 shadow-none">
          <CardBody className="flex flex-col gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-default-100 text-foreground">
              <CardIcon size={20} />
            </div>
            <h3 className="text-xl font-semibold">Cartão</h3>
            <p className="text-sm text-default-600">
              Compras parceladas organizadas automaticamente por mês.
            </p>
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[32px] border border-default-200 bg-content1 p-6">
          <h2 className="text-2xl font-semibold">Para quem é</h2>
          <p className="mt-3 text-sm text-default-600">
            Para quem quer clareza sem complicação. Ideal para:
          </p>
          <div className="mt-4 grid gap-3 text-sm text-default-600">
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Pessoas que querem sair do caos financeiro.
            </div>
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Freelancers que precisam prever fluxo de caixa.
            </div>
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Famílias que querem planejar melhor o mês.
            </div>
          </div>
        </div>
        <div className="rounded-[32px] border border-default-200 bg-content1 p-6">
          <h2 className="text-2xl font-semibold">Segurança</h2>
          <p className="mt-3 text-sm text-default-600">
            Seus dados ficam isolados por usuário e protegidos por autenticação.
          </p>
          <div className="mt-4 grid gap-3 text-sm text-default-600">
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Login seguro com Firebase Auth.
            </div>
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Regras que impedem acesso entre usuários.
            </div>
            <div className="flex items-center gap-2">
              <ShieldTick size={16} />
              Sem venda de dados ou anúncios.
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[32px] border border-default-200 bg-content1 p-6">
          <h2 className="text-2xl font-semibold">FAQ</h2>
          <Accordion
            className="mt-4"
            itemClasses={{
              title: "text-sm font-medium",
              content: "text-sm text-default-600",
            }}
          >
            <AccordionItem key="1" title="O app é realmente gratuito?">
              Sim. O CTRL Finance é gratuito e não exibe anúncios.
            </AccordionItem>
            <AccordionItem key="2" title="Preciso cadastrar cartão?">
              Não. Você pode usar apenas entradas e saídas se preferir.
            </AccordionItem>
            <AccordionItem key="3" title="Posso usar no celular?">
              Sim, o layout é responsivo e funciona bem no mobile.
            </AccordionItem>
            <AccordionItem key="4" title="Meus dados estão seguros?">
              Sim. A autenticação isola os dados por usuário.
            </AccordionItem>
          </Accordion>
        </div>
        <div className="rounded-[32px] border border-default-200 bg-content1 p-6">
          <h2 className="text-2xl font-semibold">
            Comece hoje e assuma o controle.
          </h2>
          <p className="mt-3 text-sm text-default-600">
            Leva menos de 2 minutos para organizar o mês e ver o saldo real.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              as={NextLink}
              className="bg-foreground text-background"
              href="/login"
              radius="full"
            >
              Criar minha conta grátis
            </Button>
            <Button
              as={NextLink}
              href="/login"
              radius="full"
              variant="bordered"
            >
              Já tenho conta
            </Button>
          </div>
        </div>
      </section>
    </LandingLayout>
  );
}

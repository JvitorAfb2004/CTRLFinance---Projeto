import { useEffect, useState, type ElementType } from "react";

import {
  Navbar as HeroUINavbar,
  NavbarContent,
  NavbarMenu,
  NavbarMenuToggle,
  NavbarBrand,
  NavbarItem,
  NavbarMenuItem,
} from "@heroui/navbar";
import { Button } from "@heroui/button";
import { Link } from "@heroui/link";
import { Select, SelectItem } from "@heroui/select";
import { Switch } from "@heroui/switch";
import { link as linkStyles } from "@heroui/theme";
import NextLink from "next/link";
import { useRouter } from "next/router";
import clsx from "clsx";
import {
  Card,
  ChartSquare,
  Login,
  LogoutCurve,
  Lock,
  Moon,
  ReceiptItem,
  Sun1,
  TrendDown,
  TrendUp,
  Wallet,
  WalletMoney,
} from "iconsax-react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";

import { siteConfig } from "@/config/site";
import { useAuth } from "@/contexts/auth-context";
import { useManagement } from "@/contexts/management-context";

export const Navbar = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    managementAccounts,
    activeManagementId,
    setActiveManagementId,
  } = useManagement();
  const [mounted, setMounted] = useState(false);
  const isAuthPage = router.pathname === "/login";
  const navIcons: Record<string, ElementType> = {
    "/dashboard": ChartSquare,
    "/entradas": TrendUp,
    "/saidas": TrendDown,
    "/cartoes": Card,
    "/contas": Wallet,
    "/relatorio": ReceiptItem,
  };
  const isDark = theme === "dark";
  const menuVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.05 },
    },
  };
  const menuItemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 260, damping: 22 },
    },
  };
  const iconVariants = {
    hidden: { opacity: 0, scale: 0.85 },
    show: {
      opacity: 1,
      scale: 1,
      transition: { type: "spring", stiffness: 300, damping: 18 },
    },
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <HeroUINavbar
      className="border-b border-default-200 bg-content1/80 backdrop-blur"
      maxWidth="xl"
      position="sticky"
    >
      <NavbarContent className="basis-1/5 sm:basis-full" justify="start">
        <NavbarBrand className="gap-2 max-w-fit">
          <NextLink
            className="flex justify-start items-center gap-2 text-foreground"
            href="/dashboard"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
              <WalletMoney size={18} variant="Bold" />
            </span>
            <p className="font-semibold tracking-tight">CTRL Finance</p>
          </NextLink>
        </NavbarBrand>
        {!isAuthPage ? (
          <div className="hidden lg:flex gap-4 justify-start ml-2">
            {siteConfig.navItems.map((item) => {
              const Icon = navIcons[item.href];

              return (
                <NavbarItem key={item.href}>
                  <NextLink
                    aria-current={
                      router.pathname === item.href ? "page" : undefined
                    }
                    className={clsx(
                      linkStyles({ color: "foreground" }),
                      "flex items-center gap-2",
                      router.pathname === item.href && "font-semibold",
                    )}
                    color="foreground"
                    href={item.href}
                  >
                    {Icon ? <Icon size={16} /> : null}
                    {item.label}
                  </NextLink>
                </NavbarItem>
              );
            })}
          </div>
        ) : null}
        {user && !isAuthPage && mounted ? (
          <NavbarItem className="hidden lg:flex items-center">
            {managementAccounts.length === 0 ? (
              <Button
                as={NextLink}
                className="border-default-300"
                href="/contas"
                radius="full"
                size="sm"
                variant="bordered"
              >
                Criar conta
              </Button>
            ) : (
              <Select
                aria-label="Conta de gestão"
                className="min-w-[220px]"
                selectedKeys={
                  activeManagementId ? new Set([activeManagementId]) : new Set()
                }
                size="sm"
                onSelectionChange={(keys) => {
                  const [value] = Array.from(keys);

                  if (value) {
                    setActiveManagementId(value as string);
                  }
                }}
              >
                {managementAccounts.map((account) => (
                  <SelectItem key={account.id} textValue={account.name}>
                    <span className="flex items-center gap-2">
                      {account.hasPassword ? <Lock size={12} /> : null}
                      {account.name}
                    </span>
                  </SelectItem>
                ))}
              </Select>
            )}
          </NavbarItem>
        ) : null}
      </NavbarContent>

      <NavbarContent
        className="hidden sm:flex basis-1/5 sm:basis-full"
        justify="end"
      >
        {!isAuthPage ? (
          <NavbarItem className="hidden md:flex">
            {mounted ? (
              <Switch
                aria-label="Alternar tema"
                isSelected={isDark}
                size="sm"
                onValueChange={(value) => setTheme(value ? "dark" : "light")}
                startContent={<Sun1 size={14} />}
                endContent={<Moon size={14} />}
              />
            ) : null}
          </NavbarItem>
        ) : null}
        {user ? (
          <NavbarItem className="hidden md:flex items-center gap-3">
            <Button
              className="border-default-300"
              radius="full"
              size="sm"
              startContent={<LogoutCurve size={16} />}
              variant="bordered"
              onPress={handleLogout}
            >
              Sair
            </Button>
          </NavbarItem>
        ) : (
          <NavbarItem className="hidden md:flex">
            <Button
              as={NextLink}
              className="bg-foreground text-background"
              href="/login"
              radius="full"
              size="sm"
            >
              <span className="flex items-center gap-2">
                <Login size={16} />
                Entrar
              </span>
            </Button>
          </NavbarItem>
        )}
      </NavbarContent>

      {!isAuthPage ? (
        <>
          <NavbarContent className="sm:hidden basis-1 pl-4" justify="end">
            <NavbarMenuToggle />
          </NavbarContent>

          <NavbarMenu className="overflow-x-hidden">
            <motion.div
              animate="show"
              className="mt-2 flex w-full flex-col items-start gap-4 px-4 text-left"
              initial="hidden"
              variants={menuVariants}
            >
              {user && mounted ? (
                <motion.div className="w-full" variants={menuItemVariants}>
                  {managementAccounts.length === 0 ? (
                    <Button
                      as={NextLink}
                      className="w-full justify-start px-0 text-2xl"
                      href="/contas"
                      radius="full"
                      size="lg"
                      variant="light"
                    >
                      Criar conta
                    </Button>
                  ) : (
                    <Select
                      aria-label="Conta de gestão"
                      className="w-full"
                      selectedKeys={
                        activeManagementId
                          ? new Set([activeManagementId])
                          : new Set()
                      }
                      size="lg"
                      onSelectionChange={(keys) => {
                        const [value] = Array.from(keys);

                        if (value) {
                          setActiveManagementId(value as string);
                        }
                      }}
                    >
                      {managementAccounts.map((account) => (
                        <SelectItem key={account.id} textValue={account.name}>
                          <span className="flex items-center gap-2">
                            {account.hasPassword ? <Lock size={12} /> : null}
                            {account.name}
                          </span>
                        </SelectItem>
                      ))}
                    </Select>
                  )}
                </motion.div>
              ) : null}
              {siteConfig.navMenuItems
                .filter((item) => (item.href === "/logout" ? !!user : true))
                .map((item, index) => {
                  const Icon = navIcons[item.href];

                  return (
                    <NavbarMenuItem key={`${item}-${index}`}>
                      <motion.div variants={menuItemVariants}>
                        {item.href === "/logout" ? (
                          <Button
                            className="w-full justify-start px-0 text-2xl"
                            radius="full"
                            size="lg"
                            startContent={
                              <motion.span variants={iconVariants}>
                                <LogoutCurve size={20} />
                              </motion.span>
                            }
                            variant="light"
                            onPress={handleLogout}
                          >
                            Sair
                          </Button>
                        ) : (
                          <Link
                            className="flex items-center justify-start gap-3 text-2xl"
                            color="foreground"
                            href={item.href}
                            size="lg"
                          >
                            {Icon ? (
                              <motion.span variants={iconVariants}>
                                <Icon size={18} />
                              </motion.span>
                            ) : null}
                            <span>{item.label}</span>
                          </Link>
                        )}
                      </motion.div>
                    </NavbarMenuItem>
                  );
                })}
            </motion.div>
          </NavbarMenu>
        </>
      ) : (
        <NavbarContent className="sm:hidden basis-1 pl-4" justify="end">
          <Button
            as={NextLink}
            className="bg-foreground text-background"
            href="/login"
            radius="full"
            size="sm"
          >
            <span className="flex items-center gap-2">
              <Login size={16} />
              Entrar
            </span>
          </Button>
        </NavbarContent>
      )}
    </HeroUINavbar>
  );
};

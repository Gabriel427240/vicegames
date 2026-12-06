import { startTransition } from "react";

/** Envia sem o reset automático do React 19: em caso de erro, os campos continuam preenchidos. */
export function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

"use client";

// Client component: auth forms are UI-only until feature 1 (auth). Without an
// action, a native <form> submits as GET to the current URL, which would put
// the password in the address bar and server logs. Blocking submit needs an
// event handler, so this wrapper runs in the browser. Replace it with a server
// action in feature 1.

import type { ComponentProps } from "react";

export function UiOnlyForm(props: Omit<ComponentProps<"form">, "onSubmit">) {
  return <form {...props} onSubmit={(event) => event.preventDefault()} />;
}

import { getJWTToken } from "./auth"
import { getUiLang, UI_LANG_HEADER } from "./i18n/core"

export class FetchError extends Error {
  response: Response
  data: {
    message: string
  }
  constructor({
    message,
    response,
    data,
  }: {
    message: string
    response: Response
    data: {
      message: string
    }
  }) {
    // Pass remaining arguments (including vendor specific ones) to parent constructor
    super(message)

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, FetchError)
    }

    this.name = "FetchError"
    this.response = response
    this.data = data ?? { message: message }
  }
}

export default async function fetchJson<JSON = unknown>(
  input: RequestInfo,
  init?: RequestInit
): Promise<JSON> {
  const headers = {
    "Content-Type": "application/json",
    [UI_LANG_HEADER]: getUiLang(),
  }

  const token = getJWTToken()
  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  const response = await fetch(input, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string>) },
  })

  // if the server replies, there's always some data in json
  // if there's a network error, it will throw at the previous line
  const data = await response.json()

  // response.ok is true when res.status is 2xx
  // https://developer.mozilla.org/en-US/docs/Web/API/Response/ok
  if (response.ok) {
    return data
  }

  throw new FetchError({
    // statusText is empty over HTTP/2, so prefer the message in the body
    message: data?.error || response.statusText,
    response,
    data,
  })
}

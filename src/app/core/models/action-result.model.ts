/** Every action (login, reserve, confirm...) answers with this simple object. */
export interface ActionResult {
  ok: boolean;
  error?: string;
  /** Id of the created item, when there is one. */
  id?: string;
}

export const success = (id?: string): ActionResult => ({ ok: true, id });
export const failure = (error: string): ActionResult => ({ ok: false, error });

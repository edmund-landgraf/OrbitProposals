import { z } from "zod";

const MembershipSchema = z.object({
  userId: z.string().optional(),
  role: z.string().optional(),
  status: z.string().optional(),
  user: z.object({ email: z.string().optional(), displayName: z.string().optional() }).optional(),
}).passthrough();

const OrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().optional(),
  createdAt: z.string().optional(),
  members: z.array(MembershipSchema).optional(),
  memberships: z.array(MembershipSchema).optional(),
}).passthrough();

const ResponseSchema = z.object({
  ok: z.literal(true),
  entity: z.object({ items: z.array(OrganizationSchema) }),
});

export type OrganizationSummary = {
  id: string;
  name: string;
  slug: string | null;
  createdAt: string | null;
  memberCount: number;
};

export class ProposalManagerUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProposalManagerUnavailableError";
  }
}

export class ProposalManagerClient {
  private readonly baseUrl = process.env.PROPOSAL_MANAGER_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
  private readonly token = process.env.PROPOSAL_MANAGER_ADMIN_TOKEN?.trim() ?? "";

  get configured(): boolean {
    return Boolean(this.baseUrl && this.token);
  }

  async listOrganizations(): Promise<OrganizationSummary[]> {
    if (!this.configured) {
      throw new ProposalManagerUnavailableError("Configure the Proposal Manager URL and admin API token to load organization data.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/admin/orgs`, {
        method: "GET",
        headers: { accept: "application/json", authorization: `Bearer ${this.token}` },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new ProposalManagerUnavailableError(`Proposal Manager returned HTTP ${response.status}.`);
      }
      const parsed = ResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        throw new ProposalManagerUnavailableError("Proposal Manager returned an unexpected organization response.");
      }
      return parsed.data.entity.items.map((organization) => ({
        id: organization.id,
        name: organization.name,
        slug: organization.slug ?? null,
        createdAt: organization.createdAt ?? null,
        memberCount: (organization.members ?? organization.memberships ?? []).length,
      }));
    } catch (error) {
      if (error instanceof ProposalManagerUnavailableError) throw error;
      throw new ProposalManagerUnavailableError(error instanceof Error && error.name === "AbortError"
        ? "Proposal Manager did not respond before the 8 second timeout."
        : "Could not reach the configured Proposal Manager.");
    } finally {
      clearTimeout(timeout);
    }
  }
}

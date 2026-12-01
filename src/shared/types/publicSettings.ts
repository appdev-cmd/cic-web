export type PublicBranch = Readonly<{
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  fax: string;
  workingHours: string;
  mapEmbedUrl: string;
  mapSearchQuery: string;
  isHeadOffice: boolean;
  published: boolean;
  ordering: number;
}>;

export type PublicSystemSettings = Readonly<{
  values: Readonly<Record<string, string>>;
  branches: readonly PublicBranch[];
}>;

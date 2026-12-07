export interface TechnicalSpecSection {
  id: string;
  title: string;
  subtitle: string;
  items: {
    name: string;
    detail: string;
    techOrFormat: string;
  }[];
}

export interface DeveloperIpBlueprintPayload {
  masterPrompt: string;
  addressKitPrompt: string;
  checkoutFlowPrompt: string;
  specSections: TechnicalSpecSection[];
  fullSpecText: string;
  developerDossierMd: string;
  saasContractMd: string;
}

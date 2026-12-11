import nwmlds2018 from "./2018.js";
import nwmlds2019 from "./2019.js";
import nwmlds2020 from "./2020.js";
import nwmlds2021 from "./2021.js";
import symposium2023 from "./2023.js";
import workshop2024 from "./2024.js";
import agentic2026 from "./agentic2026.js";
import webinars2020 from "./webinars2020.js";
import panel2020 from "./panel2020.js";
import webinar2021aws from "./webinar2021aws.js";

// Event pages with full content, by event slug (see siteData.js). Events without an entry keep the short page.
export const PAST_EVENTS = {
  "national-workshop-2018": nwmlds2018,
  "national-workshop-2019": nwmlds2019,
  "national-workshop-2020": nwmlds2020,
  "national-workshop-2021": nwmlds2021,
  "ai-symposium-2023": symposium2023,
  "ai-emerging-tech-workshop-2024": workshop2024,
  "agentic-ai-webinar-2026": agentic2026,
  "mountech-webinars-2020": webinars2020,
  "panel-discussion-2020": panel2020,
  "cloud-computing-aws-webinar-2021": webinar2021aws,
};

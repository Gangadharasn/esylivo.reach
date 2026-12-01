import { describe, expect, it } from "vitest";

import { parseResumeText } from "@/lib/resume-parse";
import { profileSchema } from "@/lib/validators";

const INDIAN_DEV = `RAHUL SHARMA
Senior Software Engineer | Full Stack Developer
Bengaluru, Karnataka | +91 98765 43210 | rahul.sharma@gmail.com
linkedin.com/in/rahul-sharma-dev | github.com/rahulsharma

PROFILE SUMMARY
Full stack developer with 5+ years of experience building scalable web applications using React, Node.js and AWS.
Passionate about clean code and mentoring junior engineers.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, SQL
Frameworks: React, Next.js, Express.js, Redux
Cloud & Tools: AWS, Docker, Git, Jenkins
Databases: MongoDB, PostgreSQL, Redis

WORK EXPERIENCE
Senior Software Engineer | Infosys Ltd
Jan 2022 – Present | Bengaluru
• Led a team of 4 engineers to rebuild the customer portal in Next.js, cutting page load time by 40%.
• Designed REST APIs in Node.js serving 2M requests per day.
• Set up CI/CD pipelines with Jenkins and Docker.

Software Engineer at Tata Consultancy Services
Jun 2019 - Dec 2021
- Built internal dashboards with React and Redux for a banking client.
- Migrated legacy jQuery screens to React, reducing
  bugs by 30%.

PROJECTS
Expense Tracker | React, Node.js, MongoDB
- Personal finance app with charts and monthly budgets.
Resume Builder
Tool that generates ATS friendly resumes from a simple form.
Tech: Next.js, Tailwind CSS

EDUCATION
B.E. in Computer Science | RV College of Engineering, Bengaluru | 2015 - 2019 | CGPA: 8.4/10
Class XII (CBSE) | Kendriya Vidyalaya, Mysuru | 2015 | 89%

CERTIFICATIONS
• AWS Certified Developer – Associate
• Meta Front-End Developer Professional Certificate

PERSONAL DETAILS
Current CTC: 14 LPA
Expected CTC: 22 LPA
Notice Period: 30 days
Languages: English, Hindi, Kannada
`;

const LINKEDIN = `Contact
priya.nair@outlook.com
www.linkedin.com/in/priya-nair-
data (LinkedIn)
Top Skills
Python
Machine Learning
Data Analysis
Certifications
Google Data Analytics Professional Certificate
Microsoft Certified: Azure Data Scientist Associate
Priya Nair
Data Scientist at Flipkart | Python, ML, SQL
Bengaluru, Karnataka, India
Summary
Data scientist with a background in statistics. I build recommendation
and forecasting models that ship to production.
Experience
Flipkart
Data Scientist
April 2021 - Present (3 years 8 months)
Bengaluru, Karnataka, India
Built demand forecasting models in Python that improved accuracy by 18%.
Owned the A/B testing framework for search ranking.
Mu Sigma
Decision Scientist
July 2018 - March 2021 (2 years 9 months)
Bengaluru Area, India
Delivered analytics dashboards in Tableau for retail clients.
Page 1 of 2
Education
Indian Institute of Technology, Madras
Master of Science - MS, Statistics · (2016 - 2018)
University of Kerala
Bachelor of Science - BSc, Mathematics · (2013 - 2016)
Page 2 of 2
`;

const FRESHER = `CURRICULUM VITAE

ANJALI   KUMARI
Email: anjali.k2003@gmail.com     Mobile: 9123456780
Address: Patna, Bihar

CAREER OBJECTIVE:
To obtain a challenging position as a software developer where I can use my skills in Java and web development.

SKILLS:
Java, C++, HTML, CSS, JavaScript, MySQL, Problem Solving

ACADEMIC PROJECTS
Online Library Management System
• Built a web app for issuing and returning books using Java Servlets and MySQL
• Implemented separate admin and student logins
Weather App (HTML, CSS, JavaScript)
• Shows live weather for any city using the OpenWeather API

EDUCATION
B.Tech (Computer Science and Engineering)
ABC Institute of Technology, Patna
2020 – 2024        CGPA: 7.9
Senior Secondary (12th) - BSEB, 2020, 78.4%
Matriculation (10th) - BSEB, 2018, 85%

Hobbies
Reading, Chess
`;

function validates(parsed: ReturnType<typeof parseResumeText>) {
  const result = profileSchema.safeParse(parsed);
  if (!result.success) throw new Error(JSON.stringify(result.error.issues));
}

describe("parseResumeText", () => {
  it("returns an all-empty result for empty input", () => {
    for (const input of ["", "   \n\n  ", undefined as unknown as string]) {
      const r = parseResumeText(input);
      expect(r).toMatchObject({ name: "", email: "", phone: "", headline: "", summary: "", yearsExperience: 0, currentCtc: "" });
      expect(r.skills).toEqual([]);
      expect(r.experience).toEqual([]);
      expect(r.education).toEqual([]);
      expect(r.projects).toEqual([]);
      expect(r.certifications).toEqual([]);
    }
  });

  it("parses a typical Indian developer resume", () => {
    const r = parseResumeText(INDIAN_DEV);
    expect(r.name).toBe("Rahul Sharma");
    expect(r.headline).toBe("Senior Software Engineer | Full Stack Developer");
    expect(r.email).toBe("rahul.sharma@gmail.com");
    expect(r.phone).toBe("+919876543210");
    expect(r.location).toBe("Bengaluru, Karnataka");
    expect(r.linkedin).toBe("https://www.linkedin.com/in/rahul-sharma-dev");
    expect(r.website).toBe("github.com/rahulsharma");
    expect(r.summary).toMatch(/^Full stack developer with 5\+ years/);
    expect(r.summary).toMatch(/mentoring junior engineers\.$/);
    expect(r.yearsExperience).toBe(5);
    expect(r.skills).toEqual(expect.arrayContaining(["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "AWS", "Docker", "MongoDB", "PostgreSQL", "Tailwind CSS"]));

    expect(r.experience).toHaveLength(2);
    expect(r.experience[0]).toMatchObject({ role: "Senior Software Engineer", company: "Infosys Ltd", start: "Jan 2022", end: "Present" });
    expect(r.experience[0].bullets).toHaveLength(3);
    expect(r.experience[0].bullets[1]).toBe("Designed REST APIs in Node.js serving 2M requests per day.");
    expect(r.experience[1]).toMatchObject({ role: "Software Engineer", company: "Tata Consultancy Services", start: "Jun 2019", end: "Dec 2021" });
    expect(r.experience[1].bullets).toEqual([
      "Built internal dashboards with React and Redux for a banking client.",
      "Migrated legacy jQuery screens to React, reducing bugs by 30%.",
    ]);

    expect(r.projects).toHaveLength(2);
    expect(r.projects[0]).toMatchObject({ name: "Expense Tracker", tech: "React, Node.js, MongoDB" });
    expect(r.projects[0].description).toMatch(/Personal finance app/);
    expect(r.projects[1]).toMatchObject({ name: "Resume Builder", tech: "Next.js, Tailwind CSS" });
    expect(r.projects[1].description).toMatch(/^Tool that generates/);

    expect(r.education).toHaveLength(2);
    expect(r.education[0]).toEqual({ degree: "B.E. in Computer Science", school: "RV College of Engineering, Bengaluru", year: "2019", score: "CGPA 8.4/10" });
    expect(r.education[1]).toMatchObject({ degree: "Class XII (CBSE)", school: "Kendriya Vidyalaya, Mysuru", year: "2015", score: "89%" });

    expect(r.certifications).toEqual(["AWS Certified Developer – Associate", "Meta Front-End Developer Professional Certificate"]);
    expect(r.currentCtc).toBe("14 LPA");
    expect(r.expectedCtc).toBe("22 LPA");
    expect(r.noticePeriod).toBe("30 days");
    validates(r);
  });

  it("parses a LinkedIn Save-to-PDF export", () => {
    const r = parseResumeText(LINKEDIN);
    expect(r.name).toBe("Priya Nair");
    expect(r.headline).toBe("Data Scientist at Flipkart | Python, ML, SQL");
    expect(r.location).toBe("Bengaluru, Karnataka, India");
    expect(r.email).toBe("priya.nair@outlook.com");
    expect(r.phone).toBe("");
    expect(r.linkedin).toBe("https://www.linkedin.com/in/priya-nair-data");
    expect(r.summary).toBe("Data scientist with a background in statistics. I build recommendation and forecasting models that ship to production.");
    expect(r.skills.slice(0, 3)).toEqual(["Python", "Machine Learning", "Data Analysis"]);
    expect(r.skills).toContain("Tableau");
    expect(r.certifications).toEqual(["Google Data Analytics Professional Certificate", "Microsoft Certified: Azure Data Scientist Associate"]);

    expect(r.experience).toHaveLength(2);
    expect(r.experience[0]).toMatchObject({ role: "Data Scientist", company: "Flipkart", start: "April 2021", end: "Present" });
    expect(r.experience[0].bullets).toEqual([
      "Built demand forecasting models in Python that improved accuracy by 18%.",
      "Owned the A/B testing framework for search ranking.",
    ]);
    expect(r.experience[1]).toMatchObject({ role: "Decision Scientist", company: "Mu Sigma", start: "July 2018", end: "March 2021" });
    expect(r.experience[1].bullets).toEqual(["Delivered analytics dashboards in Tableau for retail clients."]);
    expect(r.yearsExperience).toBeGreaterThanOrEqual(6);
    expect(r.yearsExperience).toBeLessThan(20);

    expect(r.education).toHaveLength(2);
    expect(r.education[0]).toMatchObject({ degree: "Master of Science - MS, Statistics", school: "Indian Institute of Technology, Madras", year: "2018" });
    expect(r.education[1]).toMatchObject({ degree: "Bachelor of Science - BSc, Mathematics", school: "University of Kerala", year: "2016" });
    validates(r);
  });

  it("parses a messy fresher resume with projects but no experience", () => {
    const r = parseResumeText(FRESHER);
    expect(r.name).toBe("Anjali Kumari");
    expect(r.headline).toBe("");
    expect(r.email).toBe("anjali.k2003@gmail.com");
    expect(r.phone).toBe("9123456780");
    expect(r.location).toBe("Patna, Bihar");
    expect(r.summary).toMatch(/^To obtain a challenging position/);
    expect(r.skills).toEqual(expect.arrayContaining(["Java", "C++", "HTML", "CSS", "JavaScript", "MySQL", "Problem Solving"]));
    expect(r.experience).toEqual([]);
    expect(r.yearsExperience).toBe(0);

    expect(r.projects).toHaveLength(2);
    expect(r.projects[0].name).toBe("Online Library Management System");
    expect(r.projects[0].description).toMatch(/issuing and returning books/);
    expect(r.projects[0].tech).toMatch(/Java/);
    expect(r.projects[1]).toMatchObject({ name: "Weather App", tech: "HTML, CSS, JavaScript" });

    expect(r.education).toHaveLength(3);
    expect(r.education[0]).toEqual({
      degree: "B.Tech (Computer Science and Engineering)",
      school: "ABC Institute of Technology, Patna",
      year: "2024",
      score: "CGPA 7.9",
    });
    expect(r.education[1]).toMatchObject({ year: "2020", score: "78.4%" });
    expect(r.education[1].degree).toMatch(/^Senior Secondary \(12th\)/);
    expect(r.education[2]).toMatchObject({ year: "2018", score: "85%" });
    expect(r.currentCtc).toBe("");
    validates(r);
  });

  it("handles one-line role/date formats and keeps limits", () => {
    const text = `Amit Verma
QA Engineer
amit@example.org
Experience
Wipro Technologies — Test Engineer    06/2020 – 05/2022
* Wrote Selenium suites.
Automation Lead, Cognizant, Jun 2022 to Till Date
${Array.from({ length: 20 }, (_, i) => `- Bullet number ${i + 1} ${"x".repeat(500)}`).join("\n")}
`;
    const r = parseResumeText(text);
    expect(r.experience).toHaveLength(2);
    expect(r.experience[0]).toMatchObject({ role: "Test Engineer", company: "Wipro Technologies", start: "06/2020", end: "05/2022" });
    expect(r.experience[1]).toMatchObject({ role: "Automation Lead", company: "Cognizant", start: "Jun 2022", end: "Present" });
    expect(r.experience[1].bullets).toHaveLength(12);
    expect(r.experience[1].bullets[0].length).toBeLessThanOrEqual(400);
    expect(r.skills).toContain("Selenium");
    validates(r);
  });

  it("never throws on odd input", () => {
    for (const input of ["@@@\n•\n-\n|||", "Experience\n2019 - 2020", "a".repeat(20000), "Education\nB.Tech\nSkills:"]) {
      expect(() => parseResumeText(input)).not.toThrow();
    }
  });
});

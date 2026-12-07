import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

// Load .env.local if MONGODB_URI isn't already in environment
if (!process.env.MONGODB_URI) {
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), "../frontend/.env.local"),
  ];
  const envPath = candidates.find((p) => fs.existsSync(p));
  if (envPath) {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/freelanceflow_saas";

import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Milestone from "../models/Milestone.js";
import Deliverable from "../models/Deliverable.js";
import Payment from "../models/Payment.js";

function daysFromNow(days) {
  return new Date(Date.now() + days * 86400000);
}

async function seed() {
  console.log(`Connecting to MongoDB: ${MONGODB_URI}`);
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB.");

  // Clear existing data
  await Promise.all([
    Payment.deleteMany({}),
    Deliverable.deleteMany({}),
    Task.deleteMany({}),
    Milestone.deleteMany({}),
    Project.deleteMany({}),
    Client.deleteMany({}),
  ]);
  console.log("Cleared existing collections.");

  // 1. 8 Sample Clients (Indian names, companies, INR context)
  const clientsData = [
    {
      fullName: "Rohan Deshmukh",
      email: "rohan.deshmukh@karmapay.in",
      phone: "+91 98201 44512",
      companyName: "KarmaPay Fintech Pvt Ltd",
      address: "Bandra Kurla Complex, Mumbai, Maharashtra",
      notes: "Prefers fortnightly sprint demos and GST-compliant invoices.",
      status: "Active",
    },
    {
      fullName: "Ananya Iyer",
      email: "ananya.iyer@vedacare.in",
      phone: "+91 99450 88219",
      companyName: "VedaCare Health Systems",
      address: "Indiranagar 100ft Road, Bengaluru, Karnataka",
      notes: "Healthcare SaaS product owner. Fast feedback via Slack.",
      status: "Active",
    },
    {
      fullName: "Vikramaditya Singh",
      email: "vikram@aravallilogistics.co.in",
      phone: "+91 98112 77340",
      companyName: "Aravalli Logistics & Fleet",
      address: "CyberHub DLF Phase 2, Gurugram, Haryana",
      notes: "Requires weekly status reports every Friday.",
      status: "Active",
    },
    {
      fullName: "Meera Nair",
      email: "meera@malabarartisans.in",
      phone: "+91 97441 66102",
      companyName: "Malabar Artisans Collective",
      address: "Panampilly Nagar, Kochi, Kerala",
      notes: "D2C e-commerce brand expanding to pan-India.",
      status: "Active",
    },
    {
      fullName: "Siddharth Kulkarni",
      email: "siddharth@sahayogedu.org",
      phone: "+91 98230 51908",
      companyName: "Sahayog EdTech Foundation",
      address: "Koregaon Park, Pune, Maharashtra",
      notes: "Milestone-based payment schedule via NEFT.",
      status: "Active",
    },
    {
      fullName: "Priya Malhotra",
      email: "priya.m@zestbite.in",
      phone: "+91 98711 33490",
      companyName: "ZestBite Cloud Kitchens",
      address: "Hauz Khas, New Delhi",
      notes: "Focus on mobile conversion optimization.",
      status: "Active",
    },
    {
      fullName: "Karthik Subramanian",
      email: "karthik@coromandelagro.com",
      phone: "+91 98400 22914",
      companyName: "Coromandel Agro Exports",
      address: "T. Nagar, Chennai, Tamil Nadu",
      notes: "B2B supplier portal maintenance client.",
      status: "Inactive",
    },
    {
      fullName: "Neha Patel",
      email: "neha.patel@navrangtextiles.in",
      phone: "+91 98250 91827",
      companyName: "Navrang Textiles & Apparel",
      address: "CG Road, Ahmedabad, Gujarat",
      notes: "Interested in phase-2 inventory analytics.",
      status: "Active",
    },
  ];

  const clients = await Client.insertMany(clientsData);
  console.log(`Inserted ${clients.length} clients.`);

  // 2. 12 Sample Projects
  const projectsData = [
    {
      title: "KarmaPay Merchant Payout Dashboard",
      description:
        "Next.js analytics portal for merchants to track settlements, GST invoices, and UPI payouts.",
      client: clients[0]._id,
      budget: 280000,
      startDate: daysFromNow(-65),
      deadline: daysFromNow(18),
      status: "In Progress",
      priority: "High",
    },
    {
      title: "KarmaPay KYC Onboarding Flow",
      description:
        "Automated PAN/GSTIN verification wizard with document upload previews.",
      client: clients[0]._id,
      budget: 140000,
      startDate: daysFromNow(-120),
      deadline: daysFromNow(-25),
      status: "Completed",
      priority: "Medium",
    },
    {
      title: "VedaCare Telehealth Booking App",
      description:
        "Patient appointment scheduling, doctor calendar sync, and prescription PDF generation.",
      client: clients[1]._id,
      budget: 350000,
      startDate: daysFromNow(-45),
      deadline: daysFromNow(28),
      status: "In Progress",
      priority: "High",
    },
    {
      title: "VedaCare Clinic Admin Portal",
      description:
        "Role-based clinic staff management and patient diagnostics tracker.",
      client: clients[1]._id,
      budget: 165000,
      startDate: daysFromNow(-150),
      deadline: daysFromNow(-60),
      status: "Completed",
      priority: "Medium",
    },
    {
      title: "Aravalli Fleet GPS Telemetry UI",
      description:
        "Real-time shipment map, route alerts, and diesel consumption analytics.",
      client: clients[2]._id,
      budget: 240000,
      startDate: daysFromNow(-30),
      deadline: daysFromNow(35),
      status: "In Progress",
      priority: "High",
    },
    {
      title: "Aravalli Warehouse Dispatch API",
      description:
        "REST backend and barcode manifest generator for hub supervisors.",
      client: clients[2]._id,
      budget: 120000,
      startDate: daysFromNow(-10),
      deadline: daysFromNow(45),
      status: "Planning",
      priority: "Medium",
    },
    {
      title: "Malabar Artisans D2C Storefront",
      description:
        "Custom Next.js storefront with curated craft collections and INR checkout.",
      client: clients[3]._id,
      budget: 190000,
      startDate: daysFromNow(-100),
      deadline: daysFromNow(-15),
      status: "Completed",
      priority: "High",
    },
    {
      title: "Malabar Artisans Lookbook Microsite",
      description:
        "Festive season campaign microsite with story-driven product showcases.",
      client: clients[3]._id,
      budget: 65000,
      startDate: daysFromNow(2),
      deadline: daysFromNow(25),
      status: "Planning",
      priority: "Low",
    },
    {
      title: "Sahayog Interactive LMS Portal",
      description:
        "Student video lessons, quiz engine, and cohort progress tracking.",
      client: clients[4]._id,
      budget: 310000,
      startDate: daysFromNow(-50),
      deadline: daysFromNow(12),
      status: "In Progress",
      priority: "High",
    },
    {
      title: "ZestBite Order Aggregation Dashboard",
      description:
        "Unified kitchen display dashboard aggregating Swiggy, Zomato, and direct orders.",
      client: clients[5]._id,
      budget: 175000,
      startDate: daysFromNow(-40),
      deadline: daysFromNow(10),
      status: "On Hold",
      priority: "Medium",
    },
    {
      title: "Coromandel B2B Export Catalogue",
      description:
        "Multi-currency inquiry portal for agricultural commodity buyers.",
      client: clients[6]._id,
      budget: 85000,
      startDate: daysFromNow(-140),
      deadline: daysFromNow(-70),
      status: "Cancelled",
      priority: "Low",
    },
    {
      title: "Navrang B2B Wholesale Order Portal",
      description:
        "Dealer login, bulk fabric SKU ordering, and dispatch status notifications.",
      client: clients[7]._id,
      budget: 210000,
      startDate: daysFromNow(-20),
      deadline: daysFromNow(40),
      status: "In Progress",
      priority: "Medium",
    },
  ];

  const projects = await Project.insertMany(projectsData);
  console.log(`Inserted ${projects.length} projects.`);

  // 3. Milestones & Tasks per project
  const milestonesToInsert = [];
  const tasksToInsert = [];
  const deliverablesToInsert = [];

  for (let idx = 0; idx < projects.length; idx++) {
    const p = projects[idx];
    const isCompleted = p.status === "Completed";
    const isPlanning = p.status === "Planning";
    const isCancelled = p.status === "Cancelled";

    const m1 = new Milestone({
      title: "Architecture & UI Wireframes",
      description: "Information architecture, schema design, and Figma sign-off.",
      project: p._id,
      dueDate: new Date(p.startDate.getTime() + 14 * 86400000),
      status: isPlanning ? "In Progress" : "Completed",
      completedAt: isPlanning ? null : daysFromNow(-10),
    });

    const m2 = new Milestone({
      title: "Production Release & QA Sign-off",
      description: "End-to-end testing, responsive QA, and production deployment.",
      project: p._id,
      dueDate: p.deadline,
      status: isCompleted ? "Completed" : isPlanning ? "Pending" : "In Progress",
      completedAt: isCompleted ? daysFromNow(-5) : null,
    });

    milestonesToInsert.push(m1, m2);

    const taskTemplates = [
      {
        title: "Database schema & API contract setup",
        priority: "High",
        milestone: m1._id,
        status: isPlanning ? "In Progress" : "Completed",
        dueOffset: -12,
      },
      {
        title: "Core UI components & responsive layout",
        priority: "Medium",
        milestone: m1._id,
        status: isCompleted ? "Completed" : isPlanning ? "To Do" : "Completed",
        dueOffset: -4,
      },
      {
        title: "REST API integration & form validation",
        priority: "High",
        milestone: m2._id,
        status: isCompleted
          ? "Completed"
          : isPlanning || isCancelled
            ? "To Do"
            : idx % 2 === 0
              ? "In Progress"
              : "To Do",
        // Make a couple of active project tasks slightly overdue for realistic alerts
        dueOffset: idx === 0 || idx === 8 ? -2 : 7,
      },
      {
        title: "Performance audit & production deployment",
        priority: "Low",
        milestone: m2._id,
        status: isCompleted ? "Completed" : "To Do",
        dueOffset: 14,
      },
    ];

    taskTemplates.forEach((tpl, tIdx) => {
      tasksToInsert.push({
        title: tpl.title,
        description: `${tpl.title} for ${p.title}`,
        project: p._id,
        milestone: tpl.milestone,
        status: tpl.status,
        priority: tpl.priority,
        dueDate: daysFromNow(tpl.dueOffset),
        order: tIdx,
        completedAt: tpl.status === "Completed" ? daysFromNow(-3) : null,
      });
    });

    // Deliverables
    deliverablesToInsert.push({
      title: `${p.title.split(" ")[0]} UI Design System & Flows`,
      description: "Component library, typography scale, and responsive prototypes.",
      project: p._id,
      fileUrl: "https://www.figma.com/community",
      fileName: "design-system-v1.fig",
      submissionDate: isPlanning ? null : daysFromNow(-18),
      status: isPlanning ? "Pending" : "Approved",
      notes: isPlanning ? "In initial wireframe review" : "Approved by client stakeholder",
    });

    if (!isPlanning && !isCancelled) {
      deliverablesToInsert.push({
        title: "Staging Build & Source Repository",
        description: "Deployable Next.js release candidate and API documentation.",
        project: p._id,
        fileUrl: "https://github.com/vercel/next.js",
        fileName: "release-candidate-v1.zip",
        submissionDate: daysFromNow(-4),
        status: isCompleted
          ? "Approved"
          : idx === 9
            ? "Revision Required"
            : "Submitted",
        notes:
          idx === 9
            ? "Client requested thermal printer receipt layout tweak."
            : "Deployed on staging for UAT verification.",
      });
    }
  }

  await Milestone.insertMany(milestonesToInsert);
  await Task.insertMany(tasksToInsert);
  await Deliverable.insertMany(deliverablesToInsert);
  console.log(
    `Inserted ${milestonesToInsert.length} milestones, ${tasksToInsert.length} tasks, ${deliverablesToInsert.length} deliverables.`
  );

  // Recalculate project progress from tasks
  for (const p of projects) {
    const pTasks = tasksToInsert.filter((t) => String(t.project) === String(p._id));
    const completed = pTasks.filter((t) => t.status === "Completed").length;
    const progress = pTasks.length > 0 ? Math.round((completed / pTasks.length) * 100) : 0;
    await Project.findByIdAndUpdate(p._id, { progress });
  }

  // 4. Payments across recent months (strictly within each project's budget)
  const paymentsData = [
    // KarmaPay Merchant Dashboard (Budget: 280,000) -> 160,000 paid
    {
      project: projects[0]._id,
      client: clients[0]._id,
      amount: 100000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-60),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-KP-202601",
      notes: "35% project kickoff advance",
    },
    {
      project: projects[0]._id,
      client: clients[0]._id,
      amount: 60000,
      paymentType: "Subsequent",
      paymentDate: daysFromNow(-18),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-KP-202614",
      notes: "Sprint 2 milestone release",
    },
    // KarmaPay KYC (Budget: 140,000) -> 140,000 paid
    {
      project: projects[1]._id,
      client: clients[0]._id,
      amount: 70000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-115),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "RTGS-KP-9910",
      notes: "50% upfront",
    },
    {
      project: projects[1]._id,
      client: clients[0]._id,
      amount: 70000,
      paymentType: "Final",
      paymentDate: daysFromNow(-26),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "RTGS-KP-9988",
      notes: "Final production sign-off settlement",
    },
    // VedaCare Telehealth (Budget: 350,000) -> 200,000 paid
    {
      project: projects[2]._id,
      client: clients[1]._id,
      amount: 125000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-42),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "IMPS-VC-4410",
      notes: "Initial architecture & design advance",
    },
    {
      project: projects[2]._id,
      client: clients[1]._id,
      amount: 75000,
      paymentType: "Subsequent",
      paymentDate: daysFromNow(-12),
      paymentMethod: "UPI",
      status: "Successful",
      transactionReference: "UPI-VC-77412",
      notes: "Booking module delivery tranche",
    },
    // VedaCare Clinic Admin (Budget: 165,000) -> 165,000 paid
    {
      project: projects[3]._id,
      client: clients[1]._id,
      amount: 165000,
      paymentType: "Final",
      paymentDate: daysFromNow(-62),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-VC-1012",
      notes: "Full settlement on go-live",
    },
    // Aravalli Fleet GPS (Budget: 240,000) -> 95,000 paid + 45,000 Pending
    {
      project: projects[4]._id,
      client: clients[2]._id,
      amount: 95000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-28),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-AL-3091",
      notes: "Kickoff retainer",
    },
    {
      project: projects[4]._id,
      client: clients[2]._id,
      amount: 45000,
      paymentType: "Subsequent",
      paymentDate: daysFromNow(-2),
      paymentMethod: "Bank Transfer",
      status: "Pending",
      transactionReference: "INV-AL-2026-09",
      notes: "Awaiting finance team NEFT release",
    },
    // Malabar Artisans D2C (Budget: 190,000) -> 190,000 paid
    {
      project: projects[6]._id,
      client: clients[3]._id,
      amount: 90000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-95),
      paymentMethod: "UPI",
      status: "Successful",
      transactionReference: "UPI-MA-11882",
      notes: "Storefront kickoff",
    },
    {
      project: projects[6]._id,
      client: clients[3]._id,
      amount: 100000,
      paymentType: "Final",
      paymentDate: daysFromNow(-16),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-MA-55201",
      notes: "Final launch handover",
    },
    // Sahayog LMS (Budget: 310,000) -> 150,000 paid
    {
      project: projects[8]._id,
      client: clients[4]._id,
      amount: 150000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-48),
      paymentMethod: "Bank Transfer",
      status: "Successful",
      transactionReference: "NEFT-SE-8821",
      notes: "Phase 1 advance",
    },
    // ZestBite (Budget: 175,000) -> 50,000 paid + 25,000 Failed
    {
      project: projects[9]._id,
      client: clients[5]._id,
      amount: 50000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-38),
      paymentMethod: "UPI",
      status: "Successful",
      transactionReference: "UPI-ZB-33091",
      notes: "Initial advance",
    },
    {
      project: projects[9]._id,
      client: clients[5]._id,
      amount: 25000,
      paymentType: "Subsequent",
      paymentDate: daysFromNow(-9),
      paymentMethod: "UPI",
      status: "Failed",
      transactionReference: "UPI-ZB-FAIL-02",
      notes: "UPI daily limit exceeded; client re-initiating via NEFT",
    },
    // Navrang Textiles (Budget: 210,000) -> 75,000 paid
    {
      project: projects[11]._id,
      client: clients[7]._id,
      amount: 75000,
      paymentType: "Advance",
      paymentDate: daysFromNow(-19),
      paymentMethod: "Cash",
      status: "Successful",
      transactionReference: "REC-NT-2026-01",
      notes: "Initial deposit receipt signed",
    },
  ];

  await Payment.insertMany(paymentsData);
  console.log(`Inserted ${paymentsData.length} payments.`);

  console.log("Database seeding complete!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});

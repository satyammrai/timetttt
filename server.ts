// 1. Load environment variables first (MUST BE AT THE VERY TOP)
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { createClient } from "@supabase/supabase-js";

// Utility: Logging for debugging environment variables
console.log("\n--- System Initialization ---");
console.log("Environment check:");
console.log("SUPABASE_URL      :", process.env.SUPABASE_URL ? "✅ Loaded" : "❌ Missing");
console.log("SUPABASE_ANON_KEY :", process.env.SUPABASE_ANON_KEY ? "✅ Loaded" : "❌ Missing");
console.log("PORT              :", process.env.PORT || 3000);
console.log("NODE_ENV          :", process.env.NODE_ENV || "development");
console.log("---------------------------\n");

const app = express();

// Middleware to parse incoming JSON payload
app.use(express.json());

const PORT = process.env.PORT || 3000;

// 2. Supabase Client Initialization (Safe / Error Handled)
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_ANON_KEY || "";

let supabase: any = null;

// Prevent crashes if the environment variables are missing
if (!supabaseUrl || !supabaseKey) {
  console.warn("⚠️ WARNING: Missing Supabase credentials in .env file.");
  console.warn("Database features will be disabled. Please update .env and restart.");
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log("✅ Supabase client connected successfully.");
  } catch (err) {
    console.error("❌ Invalid Supabase configuration:", err);
  }
}

// 3. API Endpoints

// Timetable Generation Logic
app.post("/api/generate", (req, res) => {
  const { teachers, periodsPerDay, classes } = req.body;
  
  if (!teachers || !periodsPerDay || !classes) {
    return res.status(400).json({ error: "Missing required fields: teachers, periodsPerDay, classes" });
  }

  const teacherList = teachers.split(",").map((t: string) => t.trim()).filter(Boolean);
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  
  const generateSingleDay = (day: string, teacherList: string[], classes: string[], periods: number) => {
    const dayTimetable: any = {};
    for (let p = 1; p <= periods; p++) {
      dayTimetable[p] = {};
    }

    for (let p = 1; p <= periods; p++) {
      let availableTeachersForPeriod = [...teacherList];
      
      // Shuffle classes to avoid bias
      const shuffledClasses = [...classes].sort(() => Math.random() - 0.5);
      
      for (const className of shuffledClasses) {
        const teachersUsedInClassToday = Object.values(dayTimetable)
          .map((periodData: any) => periodData[className])
          .filter(Boolean);
          
        const candidates = availableTeachersForPeriod.filter(
          t => !teachersUsedInClassToday.includes(t as never)
        );

        if (candidates.length > 0) {
          const randomIndex = Math.floor(Math.random() * candidates.length);
          const selectedTeacher = candidates[randomIndex];
          dayTimetable[p][className] = selectedTeacher;
          // Remove assigned teacher from available pool for this period
          availableTeachersForPeriod = availableTeachersForPeriod.filter(t => t !== selectedTeacher);
        } else {
          dayTimetable[p][className] = "Free";
        }
      }
    }
    return dayTimetable;
  };

  const timetable: any = {};
  for (const day of days) {
    // Try a few times to get a "good" day (fewer "Free" slots if possible)
    let bestDay = null;
    let minFree = Infinity;

    for (let attempt = 0; attempt < 5; attempt++) {
      const currentDay = generateSingleDay(day, teacherList, classes, periodsPerDay);
      const freeCount = Object.values(currentDay).reduce((acc: number, p: any) => 
        acc + (Object.values(p).filter((t: any) => t === "Free").length as number), 0 as number);
      
      if ((freeCount as number) < minFree) {
        minFree = freeCount as number;
        bestDay = currentDay;
      }
      if (minFree === 0) break;
    }
    timetable[day] = bestDay;
  }

  res.json({ timetable });
});

// Absent Teacher Logic
app.post("/api/absent", (req, res) => {
  const { timetable, absentTeacher, teachers } = req.body;
  if (!timetable || !absentTeacher || !teachers) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const teacherList = teachers.split(",").map((t: string) => t.trim()).filter(Boolean);
  
  const affectedSlots: any[] = [];
  const days = Object.keys(timetable);

  for (const day of days) {
    const periods = Object.keys(timetable[day]);
    for (const p of periods) {
      const classes = Object.keys(timetable[day][p]);
      
      // Check if absent teacher is in this slot
      let affectedClass = null;
      for (const className of classes) {
        if (timetable[day][p][className] === absentTeacher) {
          affectedClass = className;
          break;
        }
      }

      if (affectedClass) {
        // Find free teachers in this slot
        const busyTeachers = Object.values(timetable[day][p]);
        const freeTeachers = teacherList.filter(t => !busyTeachers.includes(t as never) && t !== absentTeacher);
        
        affectedSlots.push({
          day,
          period: p,
          className: affectedClass,
          freeTeachers
        });
      }
    }
  }

  res.json({ affectedSlots });
});

// Save to Supabase with robust error handling
app.post("/api/save", async (req, res) => {
  // Prevent crash if supabase is null
  if (!supabase) {
    return res.status(500).json({ error: "Database connection goes offline. Check your .env setup." });
  }

  try {
    const { timetable } = req.body;
    const { data, error } = await supabase
      .from("timetables")
      .insert([{ timetable }])
      .select();

    if (error) {
      console.error("Error saving timetable to Supabase:", error);
      return res.status(500).json({ error: error.message });
    }
    res.json({ data });
  } catch (err: any) {
    console.error("Internal server error during save:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get from Supabase with robust error handling
app.get("/api/get", async (req, res) => {
  // Prevent crash if supabase is null
  if (!supabase) {
    return res.status(500).json({ error: "Database connection is offline. Check your .env setup." });
  }

  try {
    const { data, error } = await supabase
      .from("timetables")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching timetables from Supabase:", error);
      return res.status(500).json({ error: error.message });
    }
    res.json({ data });
  } catch (err: any) {
    console.error("Internal server error during fetch:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 4. Server Startup & Vite Middleware Config
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    try {
      // Setup Vite's development middleware
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("✅ Vite middleware successfully loaded.");
    } catch (err) {
      console.error("❌ Failed to start Vite middleware:", err);
    }
  } else {
    // Serve static files when running in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bind to 0.0.0.0
  app.listen(PORT as number, "0.0.0.0", () => {
    console.log(`🚀 Server successfully started and running on http://localhost:${PORT}`);
  });
}

// Boot up the server
startServer();

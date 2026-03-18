import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Supabase client
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// Timetable Generation Logic
app.post("/api/generate", (req, res) => {
  const { teachers, periodsPerDay, classes } = req.body;
  
  if (!teachers || !periodsPerDay || !classes) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const teacherList = teachers.split(",").map((t: string) => t.trim()).filter(Boolean);
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  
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
          t => !teachersUsedInClassToday.includes(t)
        );

        if (candidates.length > 0) {
          const randomIndex = Math.floor(Math.random() * candidates.length);
          const selectedTeacher = candidates[randomIndex];
          dayTimetable[p][className] = selectedTeacher;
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
        acc + (Object.values(p).filter(t => t === "Free").length as number), 0 as number);
      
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
        const freeTeachers = teacherList.filter(t => !busyTeachers.includes(t) && t !== absentTeacher);
        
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

// Save to Supabase
app.post("/api/save", async (req, res) => {
  try {
    const { timetable } = req.body;
    if (!timetable) return res.status(400).json({ error: "No timetable provided" });

    const { data, error } = await supabase
      .from("timetables")
      .insert([{ timetable }])
      .select();

    if (error) throw error;
    res.json({ data });
  } catch (error: any) {
    console.error("Save error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get from Supabase
app.get("/api/get", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("timetables")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json({ data });
  } catch (error: any) {
    console.error("Fetch error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Delete from Supabase
app.delete("/api/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from("timetables")
      .delete()
      .eq("id", id);

    if (error) throw error;
    res.json({ success: true });
  } catch (error: any) {
    console.error("Delete error:", error);
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

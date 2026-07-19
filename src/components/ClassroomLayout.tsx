import React, { useState, useEffect } from 'react';
import { Classroom, ClassroomLayoutData, ClassroomLayoutType, TeacherPositionType, DoorPositionType } from '../types';
import { 
  Sliders, 
  UserCheck, 
  RefreshCw, 
  Printer, 
  Save, 
  Sparkles, 
  Info, 
  Layers, 
  Users, 
  Maximize2, 
  Palette, 
  CheckCircle2, 
  AlertTriangle, 
  BookOpen, 
  Undo,
  UserPlus,
  Compass,
  X,
  Upload,
  Download
} from 'lucide-react';
import { saveCloudClassroomLayout, getCloudClassroomLayout } from '../firebase';

interface ClassroomLayoutProps {
  classroom: Classroom;
  waliKelasName: string;
  waliKelasNip?: string;
  wakasekName?: string;
  wakasekNip?: string;
  roomName?: string;
}

interface SeatPosition {
  id: number;
  x: number;
  y: number;
  angle: number;
}

export const ClassroomLayout: React.FC<ClassroomLayoutProps> = ({ 
  classroom, 
  waliKelasName,
  waliKelasNip = '',
  wakasekName = 'Sarpras SMKN 6 Bengkulu',
  wakasekNip = '197410242006041002',
  roomName = ''
}) => {
  // Config States
  const [roomWidth, setRoomWidth] = useState<number>(8); // in meters
  const [roomLength, setRoomLength] = useState<number>(9); // in meters
  const [studentCount, setStudentCount] = useState<number>(32);
  const [layoutType, setLayoutType] = useState<ClassroomLayoutType>('collaborative');
  const [deskColor, setDeskColor] = useState<'wood' | 'teal' | 'blue' | 'slate' | 'emerald'>('wood');
  const [teacherPosition, setTeacherPosition] = useState<TeacherPositionType>('front');
  const [doorPosition, setDoorPosition] = useState<DoorPositionType>('front-left');
  const [rawStudentNames, setRawStudentNames] = useState<string>('');
  const [studentNames, setStudentNames] = useState<string[]>([]);
  
  // Loading & Action states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [selectedSeatIndex, setSelectedSeatIndex] = useState<number | null>(null);
  const [editNameVal, setEditNameVal] = useState<string>('');
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);

  const getLayoutLabel = (type: ClassroomLayoutType) => {
    switch (type) {
      case 'collaborative': return 'Grup Kolaboratif (Clusters)';
      case 'ushape': return 'Bentuk U (U-Shape)';
      case 'chevron': return 'Model Chevron (V-Rows)';
      case 'boardroom': return 'Konferensi (Boardroom)';
      case 'rows': return 'Baris Modern (Flexible Rows)';
      default: return 'Baris Modern';
    }
  };

  // Default names generator
  const generateDefaultNames = (count: number) => {
    return Array.from({ length: count }, (_, i) => `Siswa ${i + 1}`);
  };

  // Load layout configuration from Firestore if it exists
  useEffect(() => {
    let active = true;
    const fetchLayout = async () => {
      setIsLoading(true);
      try {
        const cloudLayout = await getCloudClassroomLayout(classroom.id);
        if (active) {
          if (cloudLayout) {
            setRoomWidth(cloudLayout.roomWidth || 8);
            setRoomLength(cloudLayout.roomLength || 9);
            setStudentCount(cloudLayout.studentCount || 32);
            setLayoutType(cloudLayout.layoutType || 'collaborative');
            setDeskColor(cloudLayout.deskColor || 'wood');
            setTeacherPosition(cloudLayout.teacherPosition || 'front');
            setDoorPosition(cloudLayout.doorPosition || 'front-left');
            
            if (cloudLayout.studentNames && cloudLayout.studentNames.length > 0) {
              setStudentNames(cloudLayout.studentNames);
              setRawStudentNames(cloudLayout.studentNames.join(', '));
            } else {
              const defaults = generateDefaultNames(cloudLayout.studentCount || 32);
              setStudentNames(defaults);
              setRawStudentNames(defaults.join(', '));
            }
          } else {
            // Default configuration if none saved - Resetting states to prevent bleed-over!
            setRoomWidth(8);
            setRoomLength(9);
            setStudentCount(32);
            setLayoutType('collaborative');
            setDeskColor('wood');
            setTeacherPosition('front');
            setDoorPosition('front-left');
            const defaults = generateDefaultNames(32);
            setStudentNames(defaults);
            setRawStudentNames(defaults.join(', '));
          }
        }
      } catch (err) {
        console.error('Failed to load classroom layout:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchLayout();
    return () => {
      active = false;
    };
  }, [classroom.id]);

  // Adjust studentNames array size when studentCount changes
  useEffect(() => {
    if (isLoading) return;
    
    // Sync studentNames list size with studentCount
    if (studentNames.length !== studentCount) {
      const updatedNames = [...studentNames];
      if (studentCount > updatedNames.length) {
        // Grow the list
        for (let i = updatedNames.length; i < studentCount; i++) {
          updatedNames.push(`Siswa ${i + 1}`);
        }
      } else {
        // Shrink the list
        updatedNames.splice(studentCount);
      }
      setStudentNames(updatedNames);
      setRawStudentNames(updatedNames.join(', '));
    }
  }, [studentCount, isLoading]);

  // Handle parsing manual student roster inputs
  const handleApplyRoster = () => {
    if (!rawStudentNames.trim()) return;
    const names = rawStudentNames
      .split(/[,;\n]/)
      .map(name => name.trim())
      .filter(name => name.length > 0);

    const finalNames = [...names];
    // Fill up remaining seats if list is shorter than studentCount
    if (finalNames.length < studentCount) {
      for (let i = finalNames.length; i < studentCount; i++) {
        finalNames.push(`Siswa ${i + 1}`);
      }
    } else if (finalNames.length > studentCount) {
      // If entered more than seat count, we can expand student count or truncate
      setStudentCount(finalNames.length);
    }
    
    setStudentNames(finalNames);
    setRawStudentNames(finalNames.join(', '));
  };

  // Shuffle Seat Assignments
  const handleShuffleSeats = () => {
    const shuffled = [...studentNames];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setStudentNames(shuffled);
    setRawStudentNames(shuffled.join(', '));
  };

  // Alphabetize Seat Assignments
  const handleAlphabetizeSeats = () => {
    const sorted = [...studentNames].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));
    setStudentNames(sorted);
    setRawStudentNames(sorted.join(', '));
  };

  // Import student names from text or CSV file
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      // Try to split by lines
      const lines = text.split(/\r?\n/);
      let names: string[] = [];

      // If only 1 line and has commas, treat as comma-separated
      if (lines.length === 1 && text.includes(',')) {
        names = text.split(',').map(n => n.trim());
      } else {
        lines.forEach(line => {
          const trimmedLine = line.trim();
          if (!trimmedLine) return;

          // Check if it looks like a CSV row with commas/semicolons
          if (trimmedLine.includes(',') || trimmedLine.includes(';')) {
            const parts = trimmedLine.split(/[,;]/).map(p => p.trim());
            // If the first part is a line number, take the second part
            const firstPartIsNumber = /^\d+$/.test(parts[0]);
            if (firstPartIsNumber && parts[1]) {
              names.push(parts[1].replace(/^["']|["']$/g, '').trim());
            } else {
              const namePart = parts.find(p => p && !/^\d+$/.test(p)) || parts[0];
              names.push(namePart.replace(/^["']|["']$/g, '').trim());
            }
          } else {
            // Strip leading list numbers e.g. "1. Ahmad" -> "Ahmad"
            const cleanName = trimmedLine.replace(/^\d+[\s.,\-)]+/, '').trim();
            if (cleanName) {
              names.push(cleanName);
            }
          }
        });
      }

      // Filter and clean final list
      const finalNames = names
        .map(n => n.replace(/^["']|["']$/g, '').trim())
        .filter(n => n.length > 0);

      if (finalNames.length === 0) {
        alert("Berkas kosong atau format tidak didukung. Pastikan berkas berisi daftar nama siswa.");
        return;
      }

      // Update student list and count
      setStudentNames(finalNames);
      setStudentCount(finalNames.length);
      setRawStudentNames(finalNames.join(', '));
      
      // Reset input element value to allow re-uploading
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Export student names to TXT or CSV file
  const handleExportRoster = (format: 'txt' | 'csv') => {
    if (studentNames.length === 0) {
      alert("Belum ada nama siswa untuk diekspor.");
      return;
    }

    let fileContent = '';
    let filename = `roster_siswa_${classroom.name.replace(/[^a-zA-Z0-9]/g, '_')}`;
    let mimeType = 'text/plain';

    if (format === 'csv') {
      fileContent = "No,Nama Siswa\n" + studentNames.map((name, index) => `${index + 1},"${name.replace(/"/g, '""')}"`).join('\n');
      filename += '.csv';
      mimeType = 'text/csv';
    } else {
      fileContent = studentNames.join('\n');
      filename += '.txt';
      mimeType = 'text/plain';
    }

    const blob = new Blob([fileContent], { type: `${mimeType};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Save changes to Firestore
  const handleSaveLayout = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    
    const layoutData: ClassroomLayoutData = {
      classId: classroom.id,
      roomWidth,
      roomLength,
      studentCount,
      layoutType,
      deskColor,
      studentNames,
      teacherPosition,
      doorPosition
    };

    // Save to LocalStorage instantly so the state is preserved locally and instantly
    try {
      localStorage.setItem(`classroom_layout_${layoutData.classId}`, JSON.stringify(layoutData));
    } catch (lsError) {
      console.warn("Could not save layout to localStorage:", lsError);
    }

    // Set save success state immediately for sub-millisecond response time!
    setSaveSuccess(true);
    setIsSaving(false);
    setTimeout(() => setSaveSuccess(false), 3000);

    // Sync with Firestore asynchronously in the background
    saveCloudClassroomLayout(layoutData).catch((err) => {
      console.error('Error saving layout to Firestore in background:', err);
    });
  };

  // Print layout triggers print window with CSS media rules targeting print zone
  const handlePrintLayout = () => {
    const isIframe = window.self !== window.top;

    if (isIframe) {
      try {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          const printContainer = document.querySelector('.print\\:block') || document.querySelector('[class*="print:block"]');
          if (printContainer) {
            const contentHtml = printContainer.innerHTML;
            printWindow.document.write(`
              <!DOCTYPE html>
              <html>
                <head>
                  <title>Cetak Blueprint - ${classroom.name}</title>
                  <style>
                    body {
                      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                      background-color: #ffffff;
                      color: #0f172a;
                      padding: 0.25rem;
                      margin: 0;
                      -webkit-print-color-adjust: exact;
                      print-color-adjust: exact;
                      max-height: 100vh;
                      overflow: hidden;
                    }
                    .flex { display: flex; }
                    .flex-col { flex-direction: column; }
                    .items-center { align-items: center; }
                    .justify-between { justify-content: space-between; }
                    .justify-center { justify-content: center; }
                    .border-b-2 { border-bottom-width: 2px; }
                    .border-b { border-bottom-width: 1px; }
                    .border-slate-300 { border-color: #cbd5e1; }
                    .border-slate-900 { border-color: #0f172a; }
                    .pb-4 { padding-bottom: 0.15rem; }
                    .mb-6 { margin-bottom: 0.25rem; }
                    .mb-8 { margin-bottom: 0.25rem; }
                    .mt-12 { margin-top: 0.25rem; }
                    .pt-8 { padding-top: 0px; }
                    .text-left { text-align: left; }
                    .text-right { text-align: right; }
                    .text-center { text-align: center; }
                    .font-bold { font-weight: 700; }
                    .font-black { font-weight: 900; }
                    .text-xs { font-size: 0.75rem; }
                    .text-sm { font-size: 0.85rem; }
                    .text-base { font-size: 1rem; }
                    .text-lg { font-size: 1.1rem; }
                    .text-slate-700 { color: #334155; }
                    .text-slate-650 { color: #475569; }
                    .text-slate-600 { color: #475569; }
                    .text-slate-500 { color: #64748b; }
                    .text-slate-950 { color: #020617; }
                    .text-slate-900 { color: #0f172a; }
                    .italic { font-style: italic; }
                    .underline { text-decoration: underline; }
                    .mt-1 { margin-top: 0.25rem; }
                    .mt-1.5 { margin-top: 0.375rem; }
                    .border { border: 1px solid #cbd5e1; }
                    .border-slate-800 { border-color: #1e293b; }
                    .border-slate-400 { border-color: #94a3b8; }
                    .p-4 { padding: 0.35rem; }
                    .p-8 { padding: 0.35rem; }
                    .rounded { border-radius: 0.375rem; }
                    .bg-slate-50 { background-color: #f8fafc; }
                    .grid { display: grid; }
                    .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                    .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
                    .gap-6 { gap: 0.35rem; }
                    .gap-12 { gap: 0.75rem; }
                    .space-y-16 > * + * { margin-top: 1rem; }
                    .space-y-12 > * + * { margin-top: 1rem; }
                    .w-48 { width: 12rem; }
                    .mx-auto { margin-left: auto; margin-right: auto; }
                    .block { display: block; }
                    .uppercase { text-transform: uppercase; }
                    .tracking-wider { tracking: 0.05em; }
                    .text-\[9px\] { font-size: 9px; }
                    .text-\[10px\] { font-size: 10px; }
                    .mb-0\.5 { margin-bottom: 0.125rem; }
                    .mt-0\.5 { margin-top: 0.125rem; }
                    svg {
                      width: 100%;
                      height: 320px;
                      max-height: 320px;
                      margin: 0 auto;
                    }
                    @media print {
                      @page {
                        size: A4 landscape;
                        margin: 0.4cm !important;
                      }
                      body {
                        padding: 0 !important;
                        margin: 0 !important;
                      }
                    }
                  </style>
                </head>
                <body>
                  <div class="print-blueprint-wrapper">
                    ${contentHtml}
                  </div>
                  <script>
                    window.onload = function() {
                      setTimeout(function() {
                        window.focus();
                        window.print();
                        setTimeout(function() {
                          window.close();
                        }, 500);
                      }, 500);
                    };
                  </script>
                </body>
              </html>
            `);
            printWindow.document.close();
            return;
          }
        }
      } catch (e) {
        console.warn("Popup blocked or document copy failed, falling back to direct print:", e);
      }
    }

    // Direct fallback
    window.focus();
    window.print();
  };

  // Generate seat coordinates based on layout types inside an SVG area of 800 x 600 px
  const getSeatPositions = (): SeatPosition[] => {
    const positions: SeatPosition[] = [];
    const svgW = 800;
    const svgH = 600;
    
    // Safety margin is calculated dynamically depending on teacher position
    const startX = teacherPosition === 'left' ? 220 : 60;
    const endX = teacherPosition === 'right' ? 580 : 740;
    const startY = teacherPosition === 'front' ? 170 : 50;
    const endY = teacherPosition === 'back' ? 430 : 560;
    const widthZone = endX - startX;
    const heightZone = endY - startY;

    if (layoutType === 'rows') {
      // Columns & Rows layout (traditional paired columns)
      // Standard paired setup: 3 double blocks (Left, Center, Right) = 6 columns
      const totalCols = 6;
      const totalRows = Math.ceil(studentCount / totalCols);

      for (let i = 0; i < studentCount; i++) {
        const colIdx = i % totalCols;
        const rowIdx = Math.floor(i / totalCols);

        // Aisle offsets
        let xOffset = 0;
        if (colIdx >= 2) xOffset += 40; // corridor between col 1-2 and 3-4
        if (colIdx >= 4) xOffset += 40; // corridor between col 3-4 and 5-6

        const colWidth = (widthZone - 80) / totalCols;
        const rowHeight = Math.max(50, Math.min(85, heightZone / Math.max(3, totalRows)));

        const x = startX + 30 + colIdx * colWidth + xOffset;
        const y = startY + 30 + rowIdx * rowHeight;

        let angle = 0;
        if (teacherPosition === 'back') angle = 180;
        else if (teacherPosition === 'left') angle = -90;
        else if (teacherPosition === 'right') angle = 90;

        positions.push({ id: i, x, y, angle });
      }
    } 
    else if (layoutType === 'ushape') {
      // U-Shape (discussion style)
      // If student count > 22, create a double nested U-Shape
      const maxSingleU = 22;
      const useDoubleU = studentCount > maxSingleU;

      if (!useDoubleU) {
        // Single U path parameterization (left, back, right, etc.) depending on teacher position
        for (let i = 0; i < studentCount; i++) {
          const t = i / Math.max(1, studentCount - 1); // 0.0 to 1.0
          let x = 0;
          let y = 0;
          let angle = 0;

          if (teacherPosition === 'front') {
            if (t <= 0.4) {
              // Left side
              const localT = t / 0.4;
              x = startX + 30;
              y = startY + localT * (heightZone - 40);
              angle = 90; // faces inwards (to the right)
            } else if (t <= 0.6) {
              // Back side
              const localT = (t - 0.4) / 0.2;
              x = startX + 30 + localT * (widthZone - 60);
              y = endY - 20;
              angle = 0; // faces inwards (upwards)
            } else {
              // Right side
              const localT = (t - 0.6) / 0.4;
              x = endX - 30;
              y = (endY - 20) - localT * (heightZone - 40);
              angle = -90; // faces inwards (to the left)
            }
          } else if (teacherPosition === 'back') {
            if (t <= 0.4) {
              // Left side
              const localT = t / 0.4;
              x = startX + 30;
              y = endY - localT * (heightZone - 40);
              angle = 90;
            } else if (t <= 0.6) {
              // Front side
              const localT = (t - 0.4) / 0.2;
              x = startX + 30 + localT * (widthZone - 60);
              y = startY + 20;
              angle = 180; // faces inwards (downwards)
            } else {
              // Right side
              const localT = (t - 0.6) / 0.4;
              x = endX - 30;
              y = startY + 20 + localT * (heightZone - 40);
              angle = -90;
            }
          } else if (teacherPosition === 'left') {
            if (t <= 0.4) {
              // Front side
              const localT = t / 0.4;
              y = startY + 30;
              x = startX + localT * (widthZone - 40);
              angle = 180;
            } else if (t <= 0.6) {
              // Right side
              const localT = (t - 0.4) / 0.2;
              y = startY + 30 + localT * (heightZone - 60);
              x = endX - 20;
              angle = -90;
            } else {
              // Back side
              const localT = (t - 0.6) / 0.4;
              y = endY - 30;
              x = endX - 20 - localT * (widthZone - 40);
              angle = 0;
            }
          } else { // right
            if (t <= 0.4) {
              // Front side
              const localT = t / 0.4;
              y = startY + 30;
              x = endX - localT * (widthZone - 40);
              angle = 180;
            } else if (t <= 0.6) {
              // Left side
              const localT = (t - 0.4) / 0.2;
              y = startY + 30 + localT * (heightZone - 60);
              x = startX + 20;
              angle = 90;
            } else {
              // Back side
              const localT = (t - 0.6) / 0.4;
              y = endY - 30;
              x = startX + 20 + localT * (widthZone - 40);
              angle = 0;
            }
          }
          positions.push({ id: i, x, y, angle });
        }
      } else {
        // Double Nested U
        // Split studentCount: Outer U gets 22, Inner U gets the remaining
        const outerCount = 22;
        const innerCount = studentCount - outerCount;

        for (let i = 0; i < studentCount; i++) {
          const isOuter = i < outerCount;
          let x = 0;
          let y = 0;
          let angle = 0;

          if (isOuter) {
            const t = i / (outerCount - 1);
            if (teacherPosition === 'front') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                x = startX + 20;
                y = startY + localT * (heightZone - 30);
                angle = 90;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                x = startX + 20 + localT * (widthZone - 40);
                y = endY - 15;
                angle = 0;
              } else {
                const localT = (t - 0.6) / 0.4;
                x = endX - 20;
                y = (endY - 15) - localT * (heightZone - 30);
                angle = -90;
              }
            } else if (teacherPosition === 'back') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                x = startX + 20;
                y = endY - localT * (heightZone - 30);
                angle = 90;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                x = startX + 20 + localT * (widthZone - 40);
                y = startY + 15;
                angle = 180;
              } else {
                const localT = (t - 0.6) / 0.4;
                x = endX - 20;
                y = startY + 15 + localT * (heightZone - 30);
                angle = -90;
              }
            } else if (teacherPosition === 'left') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                y = startY + 20;
                x = startX + localT * (widthZone - 30);
                angle = 180;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                y = startY + 20 + localT * (heightZone - 40);
                x = endX - 15;
                angle = -90;
              } else {
                const localT = (t - 0.6) / 0.4;
                y = endY - 20;
                x = endX - 15 - localT * (widthZone - 30);
                angle = 0;
              }
            } else { // right
              if (t <= 0.4) {
                const localT = t / 0.4;
                y = startY + 20;
                x = endX - localT * (widthZone - 30);
                angle = 180;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                y = startY + 20 + localT * (heightZone - 40);
                x = startX + 15;
                angle = 90;
              } else {
                const localT = (t - 0.6) / 0.4;
                y = endY - 20;
                x = startX + 15 + localT * (widthZone - 30);
                angle = 0;
              }
            }
          } else {
            // Inner U
            const innerIdx = i - outerCount;
            const t = innerIdx / Math.max(1, innerCount - 1);
            if (teacherPosition === 'front') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                x = startX + 110;
                y = (startY + 50) + localT * (heightZone - 120);
                angle = 90;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                x = startX + 110 + localT * (widthZone - 220);
                y = endY - 95;
                angle = 0;
              } else {
                const localT = (t - 0.6) / 0.4;
                x = endX - 110;
                y = (endY - 95) - localT * (heightZone - 120);
                angle = -90;
              }
            } else if (teacherPosition === 'back') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                x = startX + 110;
                y = (endY - 95) - localT * (heightZone - 120);
                angle = 90;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                x = startX + 110 + localT * (widthZone - 220);
                y = startY + 95;
                angle = 180;
              } else {
                const localT = (t - 0.6) / 0.4;
                x = endX - 110;
                y = startY + 95 + localT * (heightZone - 120);
                angle = -90;
              }
            } else if (teacherPosition === 'left') {
              if (t <= 0.4) {
                const localT = t / 0.4;
                y = startY + 110;
                x = (startX + 50) + localT * (widthZone - 120);
                angle = 180;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                y = startY + 110 + localT * (heightZone - 220);
                x = endX - 95;
                angle = -90;
              } else {
                const localT = (t - 0.6) / 0.4;
                y = endY - 110;
                x = (endX - 95) - localT * (widthZone - 120);
                angle = 0;
              }
            } else { // right
              if (t <= 0.4) {
                const localT = t / 0.4;
                y = startY + 110;
                x = (endX - 95) - localT * (widthZone - 120);
                angle = 180;
              } else if (t <= 0.6) {
                const localT = (t - 0.4) / 0.2;
                y = startY + 110 + localT * (heightZone - 220);
                x = startX + 95;
                angle = 90;
              } else {
                const localT = (t - 0.6) / 0.4;
                y = endY - 110;
                x = startX + 95 + localT * (widthZone - 120);
                angle = 0;
              }
            }
          }
          positions.push({ id: i, x, y, angle });
        }
      }
    } 
    else if (layoutType === 'collaborative') {
      // Collaborative Clusters (groups of 4-6 desks facing a common group center)
      const desksPerCluster = 4;
      const totalClusters = Math.ceil(studentCount / desksPerCluster);
      const clusterCols = totalClusters <= 4 ? 2 : 3;
      const clusterRows = Math.ceil(totalClusters / clusterCols);

      for (let i = 0; i < studentCount; i++) {
        const clusterIdx = Math.floor(i / desksPerCluster);
        const seatIdxInCluster = i % desksPerCluster;

        // Grid coordinate of cluster center
        const cCol = clusterIdx % clusterCols;
        const cRow = Math.floor(clusterIdx / clusterCols);

        // Grid positions
        const colSpacing = widthZone / Math.max(1, clusterCols - 1 + 0.8);
        const rowSpacing = heightZone / Math.max(1, clusterRows - 1 + 0.8);

        const cx = startX + 60 + cCol * colSpacing + (clusterCols === 2 ? 80 : 20);
        const cy = startY + 50 + cRow * rowSpacing + (clusterRows === 2 ? 40 : 10);

        // Desk offset from cluster center (arranged in 2x2 group)
        let x = cx;
        let y = cy;
        let angle = 0;

        if (seatIdxInCluster === 0) {
          x = cx - 35; y = cy - 25; angle = 45;   // Top-Left facing center
        } else if (seatIdxInCluster === 1) {
          x = cx + 35; y = cy - 25; angle = -45;  // Top-Right facing center
        } else if (seatIdxInCluster === 2) {
          x = cx - 35; y = cy + 25; angle = 135;  // Bottom-Left facing center
        } else {
          x = cx + 35; y = cy + 25; angle = -135; // Bottom-Right facing center
        }

        positions.push({ id: i, x, y, angle });
      }
    } 
    else if (layoutType === 'chevron') {
      // Chevron (angles pointing slightly to center whiteboard)
      const totalCols = 4; // 2 on left block, 2 on right block
      const totalRows = Math.ceil(studentCount / totalCols);

      for (let i = 0; i < studentCount; i++) {
        const colIdx = i % totalCols;
        const rowIdx = Math.floor(i / totalCols);
        
        const isLeftBlock = colIdx < 2;
        const blockCol = colIdx % 2;

        const rowHeight = Math.max(50, Math.min(85, heightZone / Math.max(3, totalRows)));
        
        let x = 0;
        let y = startY + 30 + rowIdx * rowHeight;
        let angle = 0;

        if (isLeftBlock) {
          x = startX + 50 + blockCol * 85;
          if (teacherPosition === 'front') angle = 15;
          else if (teacherPosition === 'back') angle = 165;
          else if (teacherPosition === 'left') angle = -75;
          else angle = 105;
        } else {
          x = endX - 135 + blockCol * 85;
          if (teacherPosition === 'front') angle = -15;
          else if (teacherPosition === 'back') angle = -165;
          else if (teacherPosition === 'left') angle = -105;
          else angle = 75;
        }

        positions.push({ id: i, x, y, angle });
      }
    } 
    else if (layoutType === 'boardroom') {
      // Boardroom Style (giant hollow board table in middle)
      // Distribute seats along the outline of a large rectangle
      const rectW = 440;
      const rectH = 240;
      const cx = svgW / 2;
      const cy = startY + heightZone / 2;

      const left = cx - rectW / 2;
      const right = cx + rectW / 2;
      const top = cy - rectH / 2;
      const bottom = cy + rectH / 2;

      for (let i = 0; i < studentCount; i++) {
        const t = i / studentCount; // 0.0 to 1.0 around the boardroom
        let x = 0;
        let y = 0;
        let angle = 0;

        if (t <= 0.3) {
          // Top row
          const localT = t / 0.3;
          x = left + localT * rectW;
          y = top;
          angle = 180; // Facing inward (downwards)
        } else if (t <= 0.5) {
          // Right column
          const localT = (t - 0.3) / 0.2;
          x = right;
          y = top + localT * rectH;
          angle = -90; // Facing inward (leftwards)
        } else if (t <= 0.8) {
          // Bottom row
          const localT = (t - 0.5) / 0.3;
          x = right - localT * rectW;
          y = bottom;
          angle = 0; // Facing inward (upwards)
        } else {
          // Left column
          const localT = (t - 0.8) / 0.2;
          x = left;
          y = bottom - localT * rectH;
          angle = 90; // Facing inward (rightwards)
        }

        positions.push({ id: i, x, y, angle });
      }
    }

    // Collision resolution to prevent any overlapping desks
    const iterations = 50;
    const minDistance = 50; // Minimum safe center-to-center distance for 50x24 desks

    for (let iter = 0; iter < iterations; iter++) {
      let moved = false;
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const p1 = positions[i];
          const p2 = positions[j];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < minDistance && dist > 0.1) {
            const overlap = minDistance - dist;
            // Push them apart
            const pushX = (dx / dist) * overlap * 0.5;
            const pushY = (dy / dist) * overlap * 0.5;
            p1.x -= pushX;
            p1.y -= pushY;
            p2.x += pushX;
            p2.y += pushY;
            moved = true;
          } else if (dist === 0) {
            // Tie breaker
            p1.x -= 5;
            p2.x += 5;
            p1.y -= 5;
            p2.y += 5;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    // Constrain within bounds
    for (const p of positions) {
      p.x = Math.max(startX + 30, Math.min(endX - 30, p.x));
      p.y = Math.max(startY + 25, Math.min(endY - 25, p.y));
    }

    return positions;
  };

  const seats = getSeatPositions();

  // Desk colors mapping
  const deskColorClasses = {
    wood: {
      desk: 'fill-amber-100 stroke-amber-700',
      woodGrain: 'stroke-amber-200/50',
      chair: 'fill-amber-800 stroke-amber-950 text-amber-50',
      border: 'border-amber-500',
      accent: 'bg-amber-600'
    },
    teal: {
      desk: 'fill-teal-50 stroke-teal-700',
      woodGrain: 'stroke-teal-100/50',
      chair: 'fill-teal-800 stroke-teal-950 text-teal-50',
      border: 'border-teal-500',
      accent: 'bg-teal-600'
    },
    blue: {
      desk: 'fill-blue-50 stroke-blue-700',
      woodGrain: 'stroke-blue-100/50',
      chair: 'fill-blue-800 stroke-blue-950 text-blue-50',
      border: 'border-blue-500',
      accent: 'bg-blue-600'
    },
    slate: {
      desk: 'fill-slate-100 stroke-slate-600',
      woodGrain: 'stroke-slate-200/50',
      chair: 'fill-slate-700 stroke-slate-900 text-slate-50',
      border: 'border-slate-500',
      accent: 'bg-slate-600'
    },
    emerald: {
      desk: 'fill-emerald-50 stroke-emerald-700',
      woodGrain: 'stroke-emerald-100/50',
      chair: 'fill-emerald-800 stroke-emerald-950 text-emerald-50',
      border: 'border-emerald-500',
      accent: 'bg-emerald-600'
    }
  };

  const currentColor = deskColorClasses[deskColor];

  // Ergonomic / Safety calculations
  const roomArea = roomWidth * roomLength;
  const areaPerStudent = roomArea / studentCount;
  
  // Density rating
  let densityRating: { label: string; color: string; bg: string; desc: string } = {
    label: 'Optimal',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    desc: 'Ruangan sangat ideal, sirkulasi udara luar biasa.'
  };

  if (areaPerStudent < 1.1) {
    densityRating = {
      label: 'Sangat Padat (Overcrowded)',
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/30',
      desc: 'Area di bawah 1.1 m² per siswa. Sangat sempit dan berisiko saat evakuasi darurat.'
    };
  } else if (areaPerStudent < 1.4) {
    densityRating = {
      label: 'Padat (Crowded)',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/30',
      desc: 'Area 1.1 - 1.4 m² per siswa. Cukup rapi namun sirkulasi udara perlu diperhatikan.'
    };
  } else if (areaPerStudent > 2.0) {
    densityRating = {
      label: 'Sangat Luas (Spacious)',
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/30',
      desc: 'Sangat longgar. Bisa ditambahkan area baca kelas (Pojok Literasi) atau loker siswa.'
    };
  }

  // Layout characteristics
  const getLayoutAnalysis = () => {
    switch (layoutType) {
      case 'collaborative':
        return {
          safety: 'Sangat Baik (Akses evakuasi di antara kelompok luas)',
          visibility: 'Baik (Beberapa siswa harus menoleh sedikit)',
          collab: 'Maksimal 🔥 (Sangat cocok untuk kerja tim / PjBL)',
          teacherAccess: 'Sangat Baik (Guru bisa keliling ke tiap meja)'
        };
      case 'ushape':
        return {
          safety: 'Optimal (Bagian tengah terbuka sepenuhnya)',
          visibility: 'Sangat Baik (Semua menghadap ke pusat kelas)',
          collab: 'Baik (Fokus diskusi kelas terpusat)',
          teacherAccess: 'Luar Biasa ✨ (Guru leluasa berdiri di tengah)'
        };
      case 'chevron':
        return {
          safety: 'Baik (Aisles serong ke depan)',
          visibility: 'Luar Biasa 🎯 (Pandangan lurus optimal ke proyektor)',
          collab: 'Cukup (Siswa duduk berpasangan)',
          teacherAccess: 'Sangat Baik (Jalur sirkulasi lurus)'
        };
      case 'boardroom':
        return {
          safety: 'Cukup (Bagian tengah terhalang meja)',
          visibility: 'Baik (Fokus diskusi tatap muka maksimal)',
          collab: 'Sangat Tinggi (Interaksi konferensi penuh)',
          teacherAccess: 'Cukup (Sirkulasi hanya lewat luar perimeter)'
        };
      case 'rows':
      default:
        return {
          safety: 'Cukup (Harus menjaga lorong tidak buntu)',
          visibility: 'Sangat Baik (Semua tertuju ke depan kelas)',
          collab: 'Kurang (Hanya berpasangan samping)',
          teacherAccess: 'Baik (Guru bisa melewati lorong utama)'
        };
    }
  };

  const analysis = getLayoutAnalysis();

  // Save selected seat name edit
  const handleSaveIndividualName = () => {
    if (selectedSeatIndex === null) return;
    const updated = [...studentNames];
    updated[selectedSeatIndex] = editNameVal.trim() || `Siswa ${selectedSeatIndex + 1}`;
    setStudentNames(updated);
    setRawStudentNames(updated.join(', '));
    setSelectedSeatIndex(null);
  };

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0.6cm !important;
          }
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            height: 100% !important;
          }
          #class-details-analytics-modal,
          #class-details-analytics-modal > div {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
            background: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:block {
            display: block !important;
            max-height: 100vh !important;
            box-sizing: border-box !important;
            overflow: hidden !important;
            page-break-inside: avoid !important;
            page-break-after: avoid !important;
            padding: 0.5rem !important;
          }
          /* Compressing print elements to strictly prevent multi-page overflow */
          .print\\:block svg {
            max-height: 410px !important;
            height: 410px !important;
            margin-top: 0 !important;
            margin-bottom: 0 !important;
          }
          .print\\:block .mb-8 {
            margin-bottom: 0.5rem !important;
          }
          .print\\:block .mb-6 {
            margin-bottom: 0.5rem !important;
          }
          .print\\:block .p-8 {
            padding: 0.5rem !important;
          }
          .print\\:block .p-4 {
            padding: 0.5rem !important;
          }
          .print\\:block .pb-4 {
            padding-bottom: 0.25rem !important;
          }
          .print\\:block .mt-12 {
            margin-top: 0.25rem !important;
          }
          .print\\:block .pt-8 {
            padding-top: 0 !important;
          }
          .print\\:block .gap-6 {
            gap: 0.75rem !important;
          }
        }
      `}</style>
      
      {/* Printable Blueprint - HIDDEN in Web UI, VISIBLE on printing */}
      <div className="hidden print:block bg-white text-slate-900 p-4 print:p-1.5 font-sans w-full leading-relaxed">
        <div className="text-center mb-3 print:mb-1.5 border-b border-slate-300 pb-2 print:pb-1">
          <h2 className="text-base font-bold uppercase tracking-wider text-slate-950">
            DENAH SUSUNAN TEMPAT DUDUK KELAS
          </h2>
        </div>

        {/* Info Grid: Nama Kelas, Nama Ruangan, Wali Kelas, Model Susunan */}
        <div className="grid grid-cols-4 gap-4 print:gap-2.5 border border-slate-300 rounded p-2.5 print:p-1.5 mb-3 print:mb-1.5 text-xs bg-slate-50/50">
          <div>
            <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Nama Kelas</span>
            <span className="text-sm font-black text-slate-950">{classroom.name}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Nama Ruangan</span>
            <span className="text-sm font-black text-slate-950">{roomName || '................................'}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Wali Kelas</span>
            <span className="text-sm font-bold text-slate-900">{waliKelasName || '................................'}</span>
            {waliKelasNip && <span className="block text-[10px] text-slate-500 mt-0.5">NIP. {waliKelasNip}</span>}
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Model Susunan</span>
            <span className="text-sm font-bold text-slate-900">{getLayoutLabel(layoutType)}</span>
          </div>
        </div>

        {/* Gambar Susunan (SVG Layout) */}
        <div className="border border-slate-400 p-2 print:p-1 rounded bg-white flex justify-center mb-3 print:mb-1.5">
          <svg viewBox="0 0 800 600" className="w-[100%] max-h-[320px] h-[320px] print:max-h-[320px] print:h-[320px]">
            {/* Background elements */}
            <rect width="800" height="600" fill="#f8fafc" stroke="#475569" strokeWidth="3" />
            
            {/* Room dimension labels */}
            <text x="400" y="590" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="bold">
              Lebar Ruangan: {roomWidth}m (Sisi Belakang Kelas)
            </text>
            <text x="15" y="300" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="bold" transform="rotate(-90, 15, 300)">
              Panjang Ruangan: {roomLength}m
            </text>

            {/* Dynamic Papan Tulis / Proyektor */}
            {teacherPosition === 'front' && (
              <g>
                <rect x="250" y="20" width="300" height="15" fill="#1e293b" rx="2" />
                <text x="400" y="31" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                  PAPAN TULIS UTAMA / PROYEKTOR
                </text>
              </g>
            )}
            {teacherPosition === 'back' && (
              <g>
                <rect x="250" y="565" width="300" height="15" fill="#1e293b" rx="2" />
                <text x="400" y="576" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                  PAPAN TULIS UTAMA / PROYEKTOR
                </text>
              </g>
            )}
            {teacherPosition === 'left' && (
              <g>
                <rect x="20" y="150" width="15" height="300" fill="#1e293b" rx="2" />
                <text x="31" y="300" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" transform="rotate(-90, 31, 300)">
                  PAPAN TULIS UTAMA / PROYEKTOR
                </text>
              </g>
            )}
            {teacherPosition === 'right' && (
              <g>
                <rect x="765" y="150" width="15" height="300" fill="#1e293b" rx="2" />
                <text x="776" y="300" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" transform="rotate(90, 776, 300)">
                  PAPAN TULIS UTAMA / PROYEKTOR
                </text>
              </g>
            )}

            {/* Pintu Masuk */}
            {doorPosition === 'front-left' && (
              <g>
                <rect x="45" y="10" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                <text x="85" y="22" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
              </g>
            )}
            {doorPosition === 'front-right' && (
              <g>
                <rect x="675" y="10" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                <text x="715" y="22" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
              </g>
            )}
            {doorPosition === 'back-left' && (
              <g>
                <rect x="45" y="580" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                <text x="85" y="572" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
              </g>
            )}
            {doorPosition === 'back-right' && (
              <g>
                <rect x="675" y="580" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                <text x="715" y="572" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
              </g>
            )}

            {/* Dynamic Meja & Kursi Guru */}
            {teacherPosition === 'front' && (
              <g>
                <rect x="360" y="70" width="80" height="40" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                <text x="400" y="93" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold">MEJA GURU</text>
                <circle cx="400" cy="125" r="14" fill="#64748b" stroke="#334155" />
                <text x="400" y="128" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
              </g>
            )}
            {teacherPosition === 'back' && (
              <g>
                <rect x="360" y="490" width="80" height="40" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                <text x="400" y="513" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold">MEJA GURU</text>
                <circle cx="400" cy="475" r="14" fill="#64748b" stroke="#334155" />
                <text x="400" y="478" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
              </g>
            )}
            {teacherPosition === 'left' && (
              <g>
                <rect x="70" y="260" width="40" height="80" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                <text x="93" y="304" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold" transform="rotate(-90, 93, 304)">MEJA GURU</text>
                <circle cx="125" cy="300" r="14" fill="#64748b" stroke="#334155" />
                <text x="125" y="303" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
              </g>
            )}
            {teacherPosition === 'right' && (
              <g>
                <rect x="690" y="260" width="40" height="80" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                <text x="713" y="304" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold" transform="rotate(90, 713, 304)">MEJA GURU</text>
                <circle cx="675" cy="300" r="14" fill="#64748b" stroke="#334155" />
                <text x="675" y="303" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
              </g>
            )}

            {/* Student seats render (print-friendly style) */}
            {seats.map((seat) => {
              const name = studentNames[seat.id] || `Siswa ${seat.id + 1}`;
              return (
                <g key={seat.id} transform={`translate(${seat.x}, ${seat.y}) rotate(${seat.angle})`}>
                  {/* Desk */}
                  <rect x="-24" y="-12" width="48" height="24" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" rx="3" />
                  {/* Wood Accent Line */}
                  <line x1="-24" y1="-7" x2="24" y2="-7" stroke="#94a3b8" strokeWidth="1" />
                  {/* Seat Number/Label */}
                  <text x="0" y="2.5" textAnchor="middle" fill="#1e293b" fontSize="8" fontWeight="bold">
                    {seat.id + 1}
                  </text>

                  {/* Chair */}
                  <rect x="-14" y="14" width="28" height="18" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.2" rx="2" />
                  <line x1="-10" y1="32" x2="10" y2="32" stroke="#475569" strokeWidth="1" />

                  {/* Student Name label on top of desk */}
                  <text x="0" y="-16" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="black" transform={`rotate(${-seat.angle})`}>
                    {name.length > 10 ? `${name.substring(0, 9)}..` : name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Signatures on Blueprint */}
        <div className="grid grid-cols-2 gap-8 print:gap-4 text-xs mt-6 print:mt-1 pt-4 print:pt-0 border-t border-slate-100 print:border-t-0">
          <div className="text-center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '95px' }}>
            <div>
              <p className="text-slate-600 font-medium" style={{ margin: '0', padding: '0', fontSize: '11px', lineHeight: '1.3' }}>Disetujui Oleh,</p>
              <p className="font-bold text-slate-900" style={{ margin: '0', padding: '0', fontSize: '12px', lineHeight: '1.3' }}>Wali Kelas {classroom.name}</p>
            </div>
            {/* Space for physical signature */}
            <div style={{ height: '35px' }} />
            <div>
              <p style={{ margin: '4px 0 0 0', padding: '0', fontWeight: 'bold', color: '#020617', fontSize: '12px', lineHeight: '1.1' }}>
                {waliKelasName || '( ________________________ )'}
              </p>
              <p style={{ margin: '2px 0 0 0', padding: '0', color: waliKelasNip ? '#475569' : '#94a3b8', fontSize: '10px', lineHeight: '1.1' }}>
                NIP. {waliKelasNip || '................................'}
              </p>
            </div>
          </div>
          <div className="text-center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '95px' }}>
            <div>
              <p className="text-slate-600 font-medium" style={{ margin: '0', padding: '0', fontSize: '11px', lineHeight: '1.3' }}>
                Bengkulu, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <p className="font-bold text-slate-900" style={{ margin: '0', padding: '0', fontSize: '12px', lineHeight: '1.3' }}>Wakil Kepala Sekolah Bidang Sarpras</p>
            </div>
            {/* Space for physical signature */}
            <div style={{ height: '35px' }} />
            <div>
              <p style={{ margin: '4px 0 0 0', padding: '0', fontWeight: 'bold', color: '#020617', fontSize: '12px', lineHeight: '1.1' }}>
                {wakasekName}
              </p>
              <p style={{ margin: '2px 0 0 0', padding: '0', color: wakasekNip ? '#475569' : '#94a3b8', fontSize: '10px', lineHeight: '1.1' }}>
                NIP. {wakasekNip || '................................'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* WEB VIEW UI - Hidden on Print */}
      <div className="print:hidden grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: Setup Configurator & Controls (4 cols) */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Card 1: Main Controls */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sliders className="h-4.5 w-4.5 text-blue-400" />
              <h4 className="text-sm font-bold text-slate-200">Konfigurasi Ruangan & Siswa</h4>
            </div>

            {/* Room Dimensions Sliders */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                  Lebar Ruang (W)
                </label>
                <div className="flex items-center gap-2">
                  <input 
                    type="range" 
                    min="6" 
                    max="14" 
                    step="0.5"
                    value={roomWidth}
                    onChange={(e) => setRoomWidth(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-xs font-black text-slate-200 shrink-0 w-8 text-right">
                    {roomWidth}m
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                  Panjang Ruang (L)
                </label>
                <div className="flex items-center gap-2">
                  <input 
                    type="range" 
                    min="6" 
                    max="16" 
                    step="0.5"
                    value={roomLength}
                    onChange={(e) => setRoomLength(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-xs font-black text-slate-200 shrink-0 w-8 text-right">
                    {roomLength}m
                  </span>
                </div>
              </div>
            </div>

            {/* Student Count Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                  Jumlah Siswa Kelas
                </label>
                <span className="text-xs font-black text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                  {studentCount} Siswa
                </span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="45" 
                step="1"
                value={studentCount}
                onChange={(e) => setStudentCount(parseInt(e.target.value))}
                className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
              <p className="text-[10px] text-slate-500 leading-normal">
                Ubah jumlah siswa untuk menambah atau mengurangi kursi secara real-time.
              </p>
            </div>

            {/* Arah Meja Guru & Papan Tulis */}
            <div className="space-y-2 pt-1">
              <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                Arah Meja Guru & Papan Tulis
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'front', label: 'Depan', icon: '⬆️' },
                  { id: 'back', label: 'Belakang', icon: '⬇️' },
                  { id: 'left', label: 'Kiri', icon: '⬅️' },
                  { id: 'right', label: 'Kanan', icon: '➡️' }
                ].map((pos) => {
                  const isSelected = teacherPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setTeacherPosition(pos.id as TeacherPositionType)}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg border text-center transition-all duration-200 cursor-pointer active:scale-95 ${
                        isSelected 
                          ? 'bg-blue-600/15 border-blue-500 text-blue-400 ring-1 ring-blue-500/35 font-bold' 
                          : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-sm mb-0.5">{pos.icon}</span>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider">{pos.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Menentukan letak meja guru dan papan tulis di dalam kelas. Susunan meja siswa akan menyesuaikan arah kiblat guru secara otomatis.
              </p>
            </div>

            {/* Posisi Pintu Masuk */}
            <div className="space-y-2 pt-1" id="config-door-position">
              <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                Posisi Pintu Masuk
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'front-left', label: 'Depan Kiri', icon: '↖️' },
                  { id: 'front-right', label: 'Depan Kanan', icon: '↗️' },
                  { id: 'back-left', label: 'Blak. Kiri', icon: '↙️' },
                  { id: 'back-right', label: 'Blak. Kanan', icon: '↘️' }
                ].map((pos) => {
                  const isSelected = doorPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setDoorPosition(pos.id as DoorPositionType)}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg border text-center transition-all duration-200 cursor-pointer active:scale-95 ${
                        isSelected 
                          ? 'bg-blue-600/15 border-blue-500 text-blue-400 ring-1 ring-blue-500/35 font-bold' 
                          : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-sm mb-0.5">🚪{pos.icon}</span>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider leading-none">{pos.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Menentukan letak pintu masuk kelas pada visualisasi denah.
              </p>
            </div>

            {/* Layout Type Selection */}
            <div className="space-y-2 pt-2">
              <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                Model Susunan Meja
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    id: 'collaborative',
                    name: 'Grup Kolaboratif (Clusters)',
                    desc: 'Kelompok 4 meja melingkar, ideal untuk PjBL & kerja tim.',
                    color: 'text-indigo-400 border-indigo-500/20 hover:border-indigo-500/50'
                  },
                  {
                    id: 'ushape',
                    name: 'Bentuk U (U-Shape)',
                    desc: 'Semua menghadap pusat kelas, interaksi diskusi kelas maksimal.',
                    color: 'text-teal-400 border-teal-500/20 hover:border-teal-500/50'
                  },
                  {
                    id: 'chevron',
                    name: 'Model Chevron (V-Rows)',
                    desc: 'Baris miring simetris, visibilitas maksimal ke papan tulis.',
                    color: 'text-emerald-400 border-emerald-500/20 hover:border-emerald-500/50'
                  },
                  {
                    id: 'boardroom',
                    name: 'Konferensi (Boardroom)',
                    desc: 'Satu meja rapat besar di tengah, debat & rapat interaktif.',
                    color: 'text-amber-400 border-amber-500/20 hover:border-amber-500/50'
                  },
                  {
                    id: 'rows',
                    name: 'Baris Modern (Flexible Rows)',
                    desc: 'Meja berpasangan rapi dengan lorong sirkulasi yang lapang.',
                    color: 'text-slate-400 border-slate-500/20 hover:border-slate-500/50'
                  }
                ].map((opt) => {
                  const isSelected = layoutType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setLayoutType(opt.id as ClassroomLayoutType)}
                      className={`flex items-start text-left gap-3 p-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                        isSelected 
                          ? 'bg-slate-800 border-blue-500/50 ring-1 ring-blue-500/40 shadow-md shadow-blue-500/5' 
                          : 'bg-slate-950/60 border-slate-850 hover:bg-slate-900'
                      }`}
                    >
                      <div className={`mt-0.5 rounded p-1 ${isSelected ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-900 text-slate-500'}`}>
                        <Compass className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          {opt.name}
                          {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desk Theme Colors */}
            <div className="space-y-2 pt-1">
              <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                Pilih Warna Furnitur (Meja & Kursi)
              </label>
              <div className="flex items-center gap-2">
                {[
                  { id: 'wood', name: 'Wood Brown', class: 'bg-amber-100 border-amber-700' },
                  { id: 'teal', name: 'Modern Teal', class: 'bg-teal-100 border-teal-700' },
                  { id: 'blue', name: 'Electric Blue', class: 'bg-blue-100 border-blue-700' },
                  { id: 'slate', name: 'Metal Gray', class: 'bg-slate-100 border-slate-600' },
                  { id: 'emerald', name: 'Mint Green', class: 'bg-emerald-100 border-emerald-700' }
                ].map((col) => {
                  const isSelected = deskColor === col.id;
                  return (
                    <button
                      key={col.id}
                      onClick={() => setDeskColor(col.id as any)}
                      title={col.name}
                      className={`h-7 w-7 rounded-full border-2 cursor-pointer ${col.class} transition-all duration-200 flex items-center justify-center ${
                        isSelected ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-slate-900 scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-slate-900" />}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Card 2: Student Roster Allocation */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-indigo-400" />
                <h4 className="text-sm font-bold text-slate-200">Daftar Roster & Kursi</h4>
              </div>
              <span className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                Roster Siswa
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
                Input Nama Siswa (Pisahkan dengan koma atau baris baru)
              </label>
              <textarea
                value={rawStudentNames}
                onChange={(e) => setRawStudentNames(e.target.value)}
                placeholder="Andi, Budi, Clarissa, Danny, Eka..."
                className="w-full h-24 rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 custom-scrollbar leading-relaxed font-sans"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleApplyRoster}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-[11px] font-extrabold text-slate-200 transition duration-150 border border-slate-700 flex items-center gap-1 active:scale-95 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5 text-blue-400" />
                  <span>Terapkan Nama</span>
                </button>

                <button
                  type="button"
                  onClick={handleShuffleSeats}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-[11px] font-extrabold text-slate-200 transition duration-150 border border-slate-700 flex items-center gap-1 active:scale-95 cursor-pointer"
                  title="Kocok tempat duduk siswa secara acak"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                  <span>Acak Posisi</span>
                </button>

                <button
                  type="button"
                  onClick={handleAlphabetizeSeats}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-[11px] font-extrabold text-slate-200 transition duration-150 border border-slate-700 flex items-center gap-1 active:scale-95 cursor-pointer"
                  title="Urutkan tempat duduk berdasarkan abjad nama"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Urutkan Abjad</span>
                </button>
              </div>
            </div>

            {/* Impor & Ekspor Roster Siswa */}
            <div className="border-t border-slate-850 pt-4 mt-2 space-y-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Impor & Ekspor Roster Siswa (.TXT / .CSV)
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Import area */}
                <div className="relative">
                  <input
                    type="file"
                    id="import-roster-file"
                    accept=".txt,.csv"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                  <label
                    htmlFor="import-roster-file"
                    className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-950/40 hover:bg-blue-900/40 text-[11px] font-extrabold text-blue-300 border border-blue-900/40 hover:border-blue-800 transition duration-150 cursor-pointer text-center w-full active:scale-95 h-9"
                    title="Impor daftar nama dari berkas TXT (per baris) atau CSV"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Unggah Berkas</span>
                  </label>
                </div>

                {/* Export Options */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExportRoster('txt')}
                    className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-[10px] font-extrabold text-slate-300 border border-slate-700 transition duration-150 cursor-pointer active:scale-95 h-9"
                    title="Unduh daftar nama siswa dalam format teks biasa"
                  >
                    <Download className="h-3 w-3 text-slate-400" />
                    <span>Format .TXT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportRoster('csv')}
                    className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-[10px] font-extrabold text-slate-300 border border-slate-700 transition duration-150 cursor-pointer active:scale-95 h-9"
                    title="Unduh daftar nama siswa dalam format tabel Excel/CSV"
                  >
                    <Download className="h-3 w-3 text-emerald-400" />
                    <span>Format .CSV</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-950/50 rounded-lg p-2.5 border border-slate-850 text-[10px] text-slate-500 space-y-1">
                <div className="font-bold text-slate-400 flex items-center gap-1">
                  <Info className="h-3 w-3 text-blue-400 shrink-0" />
                  <span>Petunjuk Format Berkas:</span>
                </div>
                <ul className="list-disc pl-3.5 space-y-0.5 leading-relaxed">
                  <li><strong>Teks (.txt):</strong> Tulis 1 nama per baris. Angka nomor urutan di depan nama akan dihapus secara otomatis.</li>
                  <li><strong>Tabel (.csv):</strong> Baris pertama merupakan header. Kolom nama harus berada di kolom pertama atau kedua.</li>
                </ul>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-normal">
              <strong>Tip:</strong> Anda juga bisa mengeklik meja tertentu pada gambar denah di sebelah kanan untuk mengganti nama siswa di kursi tersebut secara manual!
            </p>
          </div>

        </div>

        {/* Right column: Interactive Visual Canvas & Blueprint (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Main Visual SVG Seating Chart */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-4">
            
            {/* Seating header actions */}
            <div className="flex items-center justify-between border-b border-slate-900 pb-3.5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4.5 w-4.5 text-blue-400" />
                <h4 className="text-sm font-black text-slate-200 uppercase tracking-tight">Visual Denah Ruang</h4>
              </div>
              
              <div className="flex items-center gap-2">
                {/* Print Seating Button - Opens Print Preview first */}
                <button
                  onClick={() => setIsPrintPreviewOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-[11px] font-extrabold text-slate-200 transition duration-150 border border-slate-700 cursor-pointer active:scale-95"
                >
                  <Printer className="h-3.5 w-3.5 text-slate-400" />
                  <span>Cetak Blueprint</span>
                </button>

                {/* Save Blueprint to Firestore */}
                <button
                  onClick={handleSaveLayout}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-[11px] font-extrabold text-white transition duration-200 shadow-md shadow-blue-500/10 cursor-pointer active:scale-95"
                >
                  {isSaving ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : saveSuccess ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{saveSuccess ? 'Disimpan!' : 'Simpan Tata Letak'}</span>
                </button>
              </div>
            </div>

            {/* Live Interactive SVG Classroom Layout */}
            <div className="relative border border-slate-850 rounded-xl bg-[#070b13] overflow-hidden group shadow-inner">
              
              {/* Overlay edit state */}
              {selectedSeatIndex !== null && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-20 animate-fade-in">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-sm space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-black text-blue-400 uppercase tracking-wider">
                        Edit Penempatan Kursi #{selectedSeatIndex + 1}
                      </span>
                      <button 
                        onClick={() => setSelectedSeatIndex(null)}
                        className="text-slate-400 hover:text-slate-200 text-xs font-bold"
                      >
                        Batal
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                        Nama Siswa
                      </label>
                      <input 
                        type="text"
                        value={editNameVal}
                        onChange={(e) => setEditNameVal(e.target.value)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                        placeholder={`Siswa ${selectedSeatIndex + 1}`}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveIndividualName();
                        }}
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setSelectedSeatIndex(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-xs font-bold text-slate-300 border border-slate-700 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        onClick={handleSaveIndividualName}
                        className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-extrabold text-white cursor-pointer"
                      >
                        Simpan Nama
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Loader */}
              {isLoading && (
                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center z-10">
                  <div className="text-center space-y-2">
                    <RefreshCw className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
                    <p className="text-xs text-slate-400">Memuat blueprint tata letak kelas...</p>
                  </div>
                </div>
              )}

              {/* The Classroom Visual Canvas SVG */}
              <svg viewBox="0 0 800 600" className="w-full h-auto select-none">
                
                {/* Board grid patterns to look technical/architectural */}
                <defs>
                  <pattern id="blueprint-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="800" height="600" fill="url(#blueprint-grid)" />

                {/* Wall border line */}
                <rect x="5" y="5" width="790" height="590" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 4" />

                {/* Compass Marker */}
                <g transform="translate(750, 60)" className="opacity-45">
                  <circle cx="0" cy="0" r="15" fill="none" stroke="#475569" strokeWidth="1" />
                  <line x1="0" y1="-20" x2="0" y2="20" stroke="#475569" strokeWidth="1.5" />
                  <line x1="-20" y1="0" x2="20" y2="0" stroke="#475569" strokeWidth="1" />
                  <polygon points="0,-22 -4,-12 4,-12" fill="#3b82f6" />
                  <text x="0" y="-26" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">U</text>
                </g>

                {/* Dimension metadata in corners */}
                <text x="400" y="580" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="bold" className="font-mono">
                  SISI BELAKANG: {roomWidth} METER
                </text>
                <text x="25" y="300" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="bold" className="font-mono" transform="rotate(-90, 25, 300)">
                  SISI KANAN-KIRI: {roomLength} METER
                </text>

                {/* Dynamic Papan Tulis / Proyektor at the appropriate side */}
                {teacherPosition === 'front' && (
                  <g>
                    <rect x="230" y="22" width="340" height="18" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" rx="4" className="shadow-lg shadow-blue-500/5" />
                    <rect x="235" y="24" width="330" height="14" fill="#1e293b" rx="2" />
                    <text x="400" y="34" textAnchor="middle" fill="#60a5fa" fontSize="9" fontWeight="extrabold" letterSpacing="2">
                      🖥️ PAPAN TULIS DIGITAL & PROYEKTOR (DEPAN)
                    </text>
                  </g>
                )}
                {teacherPosition === 'back' && (
                  <g>
                    <rect x="230" y="560" width="340" height="18" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" rx="4" className="shadow-lg shadow-blue-500/5" />
                    <rect x="235" y="562" width="330" height="14" fill="#1e293b" rx="2" />
                    <text x="400" y="572" textAnchor="middle" fill="#60a5fa" fontSize="9" fontWeight="extrabold" letterSpacing="2">
                      🖥️ PAPAN TULIS DIGITAL & PROYEKTOR (BELAKANG)
                    </text>
                  </g>
                )}
                {teacherPosition === 'left' && (
                  <g>
                    <rect x="22" y="130" width="18" height="340" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" rx="4" className="shadow-lg shadow-blue-500/5" />
                    <rect x="24" y="135" width="14" height="330" fill="#1e293b" rx="2" />
                    <text x="31" y="300" textAnchor="middle" fill="#60a5fa" fontSize="9" fontWeight="extrabold" letterSpacing="2" transform="rotate(-90, 31, 300)">
                      🖥️ PAPAN TULIS DIGITAL (KIRI)
                    </text>
                  </g>
                )}
                {teacherPosition === 'right' && (
                  <g>
                    <rect x="760" y="130" width="18" height="340" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" rx="4" className="shadow-lg shadow-blue-500/5" />
                    <rect x="762" y="135" width="14" height="330" fill="#1e293b" rx="2" />
                    <text x="769" y="300" textAnchor="middle" fill="#60a5fa" fontSize="9" fontWeight="extrabold" letterSpacing="2" transform="rotate(90, 769, 300)">
                      🖥️ PAPAN TULIS DIGITAL (KANAN)
                    </text>
                  </g>
                )}

                {/* Entrance Door Indicator */}
                {doorPosition === 'front-left' && (
                  <g transform="translate(60, 5)">
                    <rect x="0" y="0" width="80" height="8" fill="#1e293b" stroke="#334155" rx="1" />
                    <path d="M 0 0 A 80 80 0 0 1 80 8" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="40" y="20" textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="bold">🚪 Pintu Utama</text>
                  </g>
                )}
                {doorPosition === 'front-right' && (
                  <g transform="translate(660, 5)">
                    <rect x="0" y="0" width="80" height="8" fill="#1e293b" stroke="#334155" rx="1" />
                    <path d="M 80 0 A 80 80 0 0 0 0 8" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="40" y="20" textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="bold">🚪 Pintu Utama</text>
                  </g>
                )}
                {doorPosition === 'back-left' && (
                  <g transform="translate(60, 587)">
                    <rect x="0" y="0" width="80" height="8" fill="#1e293b" stroke="#334155" rx="1" />
                    <path d="M 0 8 A 80 80 0 0 0 80 0" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="40" y="-10" textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="bold">🚪 Pintu Utama</text>
                  </g>
                )}
                {doorPosition === 'back-right' && (
                  <g transform="translate(660, 587)">
                    <rect x="0" y="0" width="80" height="8" fill="#1e293b" stroke="#334155" rx="1" />
                    <path d="M 80 8 A 80 80 0 0 1 0 0" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="40" y="-10" textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="bold">🚪 Pintu Utama</text>
                  </g>
                )}

                {/* Dynamic Teacher Zone */}
                {teacherPosition === 'front' && (
                  <g>
                    {/* Rug/Platform */}
                    <rect x="300" y="60" width="200" height="90" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" rx="8" />
                    {/* Teacher Desk */}
                    <rect x="350" y="75" width="100" height="42" fill="#0f172a" stroke="#475569" strokeWidth="2" rx="4" className="filter drop-shadow-md" />
                    <rect x="355" y="79" width="90" height="6" fill="#3b82f6/30" rx="1" />
                    <text x="400" y="100" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">MEJA GURU</text>
                    {/* Teacher Chair */}
                    <circle cx="400" cy="132" r="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                    <circle cx="400" cy="132" r="9" fill="#0f172a" />
                    <text x="400" y="135" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="black">GURU</text>
                  </g>
                )}
                {teacherPosition === 'back' && (
                  <g>
                    {/* Rug/Platform */}
                    <rect x="300" y="450" width="200" height="90" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" rx="8" />
                    {/* Teacher Desk */}
                    <rect x="350" y="483" width="100" height="42" fill="#0f172a" stroke="#475569" strokeWidth="2" rx="4" className="filter drop-shadow-md" />
                    <rect x="355" y="519" width="90" height="6" fill="#3b82f6/30" rx="1" />
                    <text x="400" y="508" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">MEJA GURU</text>
                    {/* Teacher Chair */}
                    <circle cx="400" cy="468" r="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                    <circle cx="400" cy="468" r="9" fill="#0f172a" />
                    <text x="400" y="471" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="black">GURU</text>
                  </g>
                )}
                {teacherPosition === 'left' && (
                  <g>
                    {/* Rug/Platform */}
                    <rect x="60" y="200" width="90" height="200" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" rx="8" />
                    {/* Teacher Desk */}
                    <rect x="75" y="250" width="42" height="100" fill="#0f172a" stroke="#475569" strokeWidth="2" rx="4" className="filter drop-shadow-md" />
                    <rect x="79" y="255" width="6" height="90" fill="#3b82f6/30" rx="1" />
                    <text x="96" y="304" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold" transform="rotate(-90, 96, 304)">MEJA GURU</text>
                    {/* Teacher Chair */}
                    <circle cx="132" cy="300" r="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                    <circle cx="132" cy="300" r="9" fill="#0f172a" />
                    <text x="132" y="303" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="black">GURU</text>
                  </g>
                )}
                {teacherPosition === 'right' && (
                  <g>
                    {/* Rug/Platform */}
                    <rect x="650" y="200" width="90" height="200" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" rx="8" />
                    {/* Teacher Desk */}
                    <rect x="683" y="250" width="42" height="100" fill="#0f172a" stroke="#475569" strokeWidth="2" rx="4" className="filter drop-shadow-md" />
                    <rect x="715" y="255" width="6" height="90" fill="#3b82f6/30" rx="1" />
                    <text x="704" y="304" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold" transform="rotate(90, 704, 304)">MEJA GURU</text>
                    {/* Teacher Chair */}
                    <circle cx="668" cy="300" r="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                    <circle cx="668" cy="300" r="9" fill="#0f172a" />
                    <text x="668" y="303" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="black">GURU</text>
                  </g>
                )}

                {/* Student Desks & Chairs Loop */}
                {seats.map((seat) => {
                  const studentName = studentNames[seat.id] || `Siswa ${seat.id + 1}`;
                  const isAssigned = studentName !== `Siswa ${seat.id + 1}`;
                  
                  return (
                    <g 
                      key={seat.id} 
                      transform={`translate(${seat.x}, ${seat.y}) rotate(${seat.angle})`}
                      onClick={() => {
                        setSelectedSeatIndex(seat.id);
                        setEditNameVal(studentName);
                      }}
                      className="cursor-pointer group/seat"
                    >
                      {/* Desk Shape */}
                      <rect 
                        x="-25" 
                        y="-12" 
                        width="50" 
                        height="24" 
                        rx="4" 
                        className={`transition-all duration-200 ${currentColor.desk} group-hover/seat:stroke-blue-400 group-hover/seat:fill-blue-50/20`}
                        strokeWidth="1.8"
                        filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.4))"
                      />

                      {/* Desk Wood Grain details */}
                      <path d="M -20 -4 C -10 -5, 10 -3, 20 -4" fill="none" className={currentColor.woodGrain} strokeWidth="1" />
                      <path d="M -15 2 C -5 1, 5 3, 15 2" fill="none" className={currentColor.woodGrain} strokeWidth="0.8" />

                      {/* Seat Index Number in Circle */}
                      <circle cx="-16" cy="0" r="5.5" fill="#0f172a" stroke="#334155" strokeWidth="1" />
                      <text x="-16" y="2.5" textAnchor="middle" fill="#94a3b8" fontSize="7" fontWeight="bold" className="font-mono">
                        {seat.id + 1}
                      </text>

                      {/* Desk Center Indicator */}
                      <circle cx="16" cy="0" r="1.5" fill="#3b82f6" opacity="0.3" />

                      {/* Chair Shape (tucked in) */}
                      <rect 
                        x="-15" 
                        y="14" 
                        width="30" 
                        height="18" 
                        rx="3" 
                        className={`transition-all duration-200 ${currentColor.chair} group-hover/seat:fill-blue-800`}
                        strokeWidth="1.5"
                      />
                      {/* Chair back support line */}
                      <rect x="-11" y="26" width="22" height="3" rx="1" fill="#0f172a" opacity="0.5" />

                      {/* Hover ring */}
                      <rect 
                        x="-28" 
                        y="-15" 
                        width="56" 
                        height="50" 
                        rx="6" 
                        fill="none" 
                        stroke="#3b82f6" 
                        strokeWidth="1.5" 
                        className="opacity-0 group-hover/seat:opacity-40 transition-all pointer-events-none" 
                        strokeDasharray="3 2"
                      />

                      {/* Student Name Overlay Text (Faces upright on screen, counter-rotated) */}
                      <text 
                        x="0" 
                        y="-17" 
                        textAnchor="middle" 
                        className={`transition-all ${isAssigned ? 'fill-blue-400 font-extrabold text-[8.5px]' : 'fill-slate-400 text-[8px] font-bold'} group-hover/seat:fill-blue-200`}
                        transform={`rotate(${-seat.angle})`}
                      >
                        {studentName.length > 10 ? `${studentName.substring(0, 8)}..` : studentName}
                      </text>
                    </g>
                  );
                })}

              </svg>

              {/* Bottom bar of canvas */}
              <div className="absolute bottom-3 left-3 bg-slate-900/95 border border-slate-800 rounded-lg py-1.5 px-3 flex items-center gap-3 text-[10px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded bg-amber-500" />
                  <span>Meja Kayu</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  <span>Siswa Terpilih</span>
                </div>
                <div className="text-slate-550 border-l border-slate-800 pl-3">
                  Klik meja untuk edit nama
                </div>
              </div>
            </div>

          </div>

          {/* Analysis Report Cards (Bento) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Card A: Room Density */}
            <div className={`rounded-xl border p-4 flex flex-col justify-between ${densityRating.bg}`}>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Kepadatan Ruangan (Density Ratio)
                  </span>
                  <Info className="h-3.5 w-3.5 text-slate-500" />
                </div>
                <h5 className={`text-lg font-black mt-2 ${densityRating.color}`}>
                  {densityRating.label}
                </h5>
                <p className="text-xs text-slate-350 mt-1 leading-normal">
                  {densityRating.desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/50 flex justify-between items-center text-[11px] text-slate-400 font-mono">
                <span>Rasio Luas/Siswa:</span>
                <span className="font-bold text-slate-200">
                  {areaPerStudent.toFixed(2)} m² / anak
                </span>
              </div>
            </div>

            {/* Card B: Ergonomic Compliance Metrics */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4 space-y-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Analisis Kepatuhan Tata Ruang Modern
              </span>
              
              <div className="space-y-2 text-xs">
                {/* Evakuasi Keselamatan */}
                <div className="flex justify-between items-center bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400">Jalur Evakuasi:</span>
                  <span className="font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {analysis.safety}
                  </span>
                </div>

                {/* Kolaborasi Siswa */}
                <div className="flex justify-between items-center bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400">Tingkat Kolaborasi:</span>
                  <span className="font-bold text-indigo-400">
                    {analysis.collab}
                  </span>
                </div>

                {/* Visibilitas Guru */}
                <div className="flex justify-between items-center bg-slate-950/60 p-2 rounded-lg border border-slate-850">
                  <span className="text-slate-400">Line of Sight Guru:</span>
                  <span className="font-bold text-blue-400">
                    {analysis.visibility}
                  </span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* PRINT PREVIEW MODAL */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Printer className="h-5 w-5 text-blue-500" />
                <div>
                  <h3 className="text-base font-black text-slate-200 uppercase tracking-tight">Print Preview Layout Kelas</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Tinjau denah tempat duduk Anda sebelum dicetak ke kertas.</p>
                </div>
              </div>
              <button
                onClick={() => setIsPrintPreviewOpen(false)}
                className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800/60 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body (Scrollable container showing realistic paper sheet) */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-950 flex justify-center custom-scrollbar">
              {/* Paper Sheet (A4 Landscape aspect or similar) */}
              <div 
                className="bg-white text-slate-950 shadow-xl p-4 rounded border border-slate-300 w-full max-w-4xl"
                style={{ minHeight: '500px', fontFamily: 'system-ui, -apple-system, sans-serif' }}
              >
                {/* Title */}
                <div className="text-center mb-3 border-b border-slate-300 pb-1.5">
                  <h2 className="text-base font-bold uppercase tracking-wider text-slate-950">
                    DENAH SUSUNAN TEMPAT DUDUK KELAS
                  </h2>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-4 gap-4 border border-slate-300 rounded p-2.5 mb-3 text-xs bg-slate-50">
                  <div>
                    <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Nama Kelas</span>
                    <span className="text-sm font-black text-slate-950">{classroom.name}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Nama Ruangan</span>
                    <span className="text-sm font-black text-slate-950">{roomName || '................................'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Wali Kelas</span>
                    <span className="text-sm font-bold text-slate-900">{waliKelasName || '................................'}</span>
                    {waliKelasNip && <span className="block text-[10px] text-slate-500 mt-0.5">NIP. {waliKelasNip}</span>}
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase block text-[9px] tracking-wider mb-0.5">Model Susunan</span>
                    <span className="text-sm font-bold text-slate-900">{getLayoutLabel(layoutType)}</span>
                  </div>
                </div>

                {/* SVG Seating Layout Display */}
                <div className="border border-slate-300 p-2 rounded bg-white flex justify-center mb-3">
                  <svg viewBox="0 0 800 600" className="w-[100%] max-h-[320px] h-[320px]">
                    {/* Background elements */}
                    <rect width="800" height="600" fill="#f8fafc" stroke="#475569" strokeWidth="3" />
                    
                    {/* Room dimension labels */}
                    <text x="400" y="590" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="bold">
                      Lebar Ruangan: {roomWidth}m (Sisi Belakang Kelas)
                    </text>
                    <text x="15" y="300" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="bold" transform="rotate(-90, 15, 300)">
                      Panjang Ruangan: {roomLength}m
                    </text>

                    {/* Dynamic Papan Tulis / Proyektor */}
                    {teacherPosition === 'front' && (
                      <g>
                        <rect x="250" y="20" width="300" height="15" fill="#1e293b" rx="2" />
                        <text x="400" y="31" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                          PAPAN TULIS UTAMA / PROYEKTOR
                        </text>
                      </g>
                    )}
                    {teacherPosition === 'back' && (
                      <g>
                        <rect x="250" y="565" width="300" height="15" fill="#1e293b" rx="2" />
                        <text x="400" y="576" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                          PAPAN TULIS UTAMA / PROYEKTOR
                        </text>
                      </g>
                    )}
                    {teacherPosition === 'left' && (
                      <g>
                        <rect x="20" y="150" width="15" height="300" fill="#1e293b" rx="2" />
                        <text x="31" y="300" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" transform="rotate(-90, 31, 300)">
                          PAPAN TULIS UTAMA / PROYEKTOR
                        </text>
                      </g>
                    )}
                    {teacherPosition === 'right' && (
                      <g>
                        <rect x="765" y="150" width="15" height="300" fill="#1e293b" rx="2" />
                        <text x="776" y="300" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" transform="rotate(90, 776, 300)">
                          PAPAN TULIS UTAMA / PROYEKTOR
                        </text>
                      </g>
                    )}

                    {/* Pintu Masuk */}
                    {doorPosition === 'front-left' && (
                      <g>
                        <rect x="45" y="10" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                        <text x="85" y="22" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
                      </g>
                    )}
                    {doorPosition === 'front-right' && (
                      <g>
                        <rect x="675" y="10" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                        <text x="715" y="22" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
                      </g>
                    )}
                    {doorPosition === 'back-left' && (
                      <g>
                        <rect x="45" y="580" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                        <text x="85" y="572" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
                      </g>
                    )}
                    {doorPosition === 'back-right' && (
                      <g>
                        <rect x="675" y="580" width="80" height="10" fill="#cbd5e1" stroke="#475569" />
                        <text x="715" y="572" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="bold">PINTU UTAMA</text>
                      </g>
                    )}

                    {/* Dynamic Meja & Kursi Guru */}
                    {teacherPosition === 'front' && (
                      <g>
                        <rect x="360" y="70" width="80" height="40" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                        <text x="400" y="93" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold">MEJA GURU</text>
                        <circle cx="400" cy="125" r="14" fill="#64748b" stroke="#334155" />
                        <text x="400" y="128" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
                      </g>
                    )}
                    {teacherPosition === 'back' && (
                      <g>
                        <rect x="360" y="490" width="80" height="40" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                        <text x="400" y="513" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold">MEJA GURU</text>
                        <circle cx="400" cy="475" r="14" fill="#64748b" stroke="#334155" />
                        <text x="400" y="478" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
                      </g>
                    )}
                    {teacherPosition === 'left' && (
                      <g>
                        <rect x="70" y="260" width="40" height="80" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                        <text x="93" y="304" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold" transform="rotate(-90, 93, 304)">MEJA GURU</text>
                        <circle cx="125" cy="300" r="14" fill="#64748b" stroke="#334155" />
                        <text x="125" y="303" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
                      </g>
                    )}
                    {teacherPosition === 'right' && (
                      <g>
                        <rect x="690" y="260" width="40" height="80" fill="#cbd5e1" stroke="#334155" strokeWidth="2" rx="4" />
                        <text x="713" y="304" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="bold" transform="rotate(90, 713, 304)">MEJA GURU</text>
                        <circle cx="675" cy="300" r="14" fill="#64748b" stroke="#334155" />
                        <text x="675" y="303" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">GURU</text>
                      </g>
                    )}

                    {/* Student seats render (print-friendly style) */}
                    {seats.map((seat) => {
                      const name = studentNames[seat.id] || `Siswa ${seat.id + 1}`;
                      return (
                        <g key={seat.id} transform={`translate(${seat.x}, ${seat.y}) rotate(${seat.angle})`}>
                          {/* Desk */}
                          <rect x="-24" y="-12" width="48" height="24" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" rx="3" />
                          {/* Wood Accent Line */}
                          <line x1="-24" y1="-7" x2="24" y2="-7" stroke="#94a3b8" strokeWidth="1" />
                          {/* Seat Number/Label */}
                          <text x="0" y="2.5" textAnchor="middle" fill="#1e293b" fontSize="8" fontWeight="bold">
                            {seat.id + 1}
                          </text>

                          {/* Chair */}
                          <rect x="-14" y="14" width="28" height="18" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.2" rx="2" />
                          <line x1="-10" y1="32" x2="10" y2="32" stroke="#475569" strokeWidth="1" />

                          {/* Student Name label on top of desk */}
                          <text x="0" y="-16" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="black" transform={`rotate(${-seat.angle})`}>
                            {name.length > 10 ? `${name.substring(0, 9)}..` : name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Signatures on Blueprint */}
                <div className="grid grid-cols-2 gap-4 text-xs mt-4 pt-2 border-t border-slate-100">
                  <div className="text-center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '95px' }}>
                    <div>
                      <p className="text-slate-500 font-medium" style={{ margin: '0', padding: '0', fontSize: '11px', lineHeight: '1.3' }}>Disetujui Oleh,</p>
                      <p className="font-bold text-slate-800" style={{ margin: '0', padding: '0', fontSize: '12px', lineHeight: '1.3' }}>Wali Kelas {classroom.name}</p>
                    </div>
                    {/* Space for physical signature */}
                    <div style={{ height: '35px' }} />
                    <div>
                      <p style={{ margin: '4px 0 0 0', padding: '0', fontWeight: 'bold', color: '#020617', fontSize: '12px', lineHeight: '1.1' }}>
                        {waliKelasName || '( ________________________ )'}
                      </p>
                      <p style={{ margin: '2px 0 0 0', padding: '0', color: waliKelasNip ? '#64748b' : '#94a3b8', fontSize: '10px', lineHeight: '1.1' }}>
                        NIP. {waliKelasNip || '................................'}
                      </p>
                    </div>
                  </div>
                  <div className="text-center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '95px' }}>
                    <div>
                      <p className="text-slate-500 font-medium" style={{ margin: '0', padding: '0', fontSize: '11px', lineHeight: '1.3' }}>
                        Bengkulu, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <p className="font-bold text-slate-800" style={{ margin: '0', padding: '0', fontSize: '12px', lineHeight: '1.3' }}>Wakil Kepala Sekolah Bidang Sarpras</p>
                    </div>
                    {/* Space for physical signature */}
                    <div style={{ height: '35px' }} />
                    <div>
                      <p style={{ margin: '4px 0 0 0', padding: '0', fontWeight: 'bold', color: '#020617', fontSize: '12px', lineHeight: '1.1' }}>
                        {wakasekName}
                      </p>
                      <p style={{ margin: '2px 0 0 0', padding: '0', color: wakasekNip ? '#64748b' : '#94a3b8', fontSize: '10px', lineHeight: '1.1' }}>
                        NIP. {wakasekNip || '................................'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-800 bg-slate-900/60">
              <button
                onClick={() => setIsPrintPreviewOpen(false)}
                className="px-4 py-2 text-xs font-extrabold text-slate-400 hover:text-slate-200 border border-slate-850 hover:bg-slate-850 rounded-xl transition cursor-pointer animate-none"
              >
                Kembali ke Editor
              </button>
              <button
                onClick={() => {
                  setIsPrintPreviewOpen(false);
                  setTimeout(() => {
                    handlePrintLayout();
                  }, 150);
                }}
                className="flex items-center gap-2 px-5 py-2.5 text-xs font-black bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg hover:shadow-blue-500/20 active:scale-95 transition cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Cetak Denah (A4)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Check, 
  MapPin, 
  User, 
  CloudSun, 
  Cloud, 
  CloudRain, 
  Camera, 
  Trash2, 
  FileText, 
  CheckCircle2, 
  Info, 
  ChevronRight, 
  ListTodo
} from "lucide-react";

// Definição de Tipos e Interfaces
interface StaffMember {
  id: string | number;
  name: string;
  role: "colab" | "diarista" | "prestador";
  present: boolean;
  count?: number; // Quantidade de prestadores na equipe
}

interface PhotoRecord {
  id: string;
  base64: string;
  caption: string;
}

// Valores iniciais solicitados pelo usuário
const INITIAL_STAFF: StaffMember[] = [
  { id: "1", name: "Valtenor Honório de Almeida Filho", role: "colab", present: false },
  { id: "2", name: "Cicero Dantas Cavalcantes", role: "colab", present: false },
  { id: "3", name: "Darcy Rickson Borges da Silva", role: "colab", present: false },
  { id: "4", name: "Rodrigo Coelho", role: "diarista", present: false },
  { id: "5", name: "José", role: "diarista", present: false },
  { id: "6", name: "Daniel", role: "diarista", present: false },
  { id: "7", name: "Jequiá", role: "diarista", present: false },
  { id: "8", name: "Gesso", role: "prestador", present: false, count: 1 },
  { id: "9", name: "Ceramistas", role: "prestador", present: false, count: 1 },
];

export default function App() {
  // --- Estados do Aplicativo (Sincronizados com LocalStorage) ---
  const [staff, setStaff] = useState<StaffMember[]>(() => {
    const saved = localStorage.getItem("react_diario_staff");
    return saved ? JSON.parse(saved) : INITIAL_STAFF;
  });
  
  const [weather, setWeather] = useState<"Ensolarado" | "Nublado" | "Chuvoso">(() => {
    const saved = localStorage.getItem("react_diario_weather");
    return (saved as any) || "Ensolarado";
  });

  const [author, setAuthor] = useState(() => {
    return localStorage.getItem("react_diario_author") || "Eng. Residente";
  });

  const [locationName, setLocationName] = useState(() => {
    return localStorage.getItem("react_diario_location") || "Residencial Bella Vista";
  });

  const [description, setDescription] = useState(() => {
    return localStorage.getItem("react_diario_description") || "";
  });

  const [photos, setPhotos] = useState<PhotoRecord[]>(() => {
    const saved = localStorage.getItem("react_diario_photos");
    return saved ? JSON.parse(saved) : [];
  });

  // --- Estados de Controle de UI ---
  const [activeStaffTab, setActiveStaffTab] = useState<"colab" | "diarista" | "prestador">("colab");
  const [newStaffName, setNewStaffName] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "normal" | "success" | "error" } | null>(null);

  // Auto-salvamento no LocalStorage toda vez que algo muda
  useEffect(() => {
    localStorage.setItem("react_diario_staff", JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem("react_diario_weather", weather);
  }, [weather]);

  useEffect(() => {
    localStorage.setItem("react_diario_author", author);
  }, [author]);

  useEffect(() => {
    localStorage.setItem("react_diario_location", locationName);
  }, [locationName]);

  useEffect(() => {
    localStorage.setItem("react_diario_description", description);
  }, [description]);

  useEffect(() => {
    localStorage.setItem("react_diario_photos", JSON.stringify(photos));
  }, [photos]);

  // Função Auxiliar para Toasts temporários
  const triggerToast = (msg: string, type: "normal" | "success" | "error" = "normal") => {
    setToast({ message: msg, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // --- Regra 1: Gestão de Presenças ---
  const togglePresence = (id: string | number) => {
    setStaff(prev => prev.map(m => m.id === id ? { ...m, present: !m.present } : m));
  };

  const adjustStaffCount = (id: string | number, amount: number) => {
    setStaff(prev => prev.map(m => {
      if (m.id === id) {
        const currentCount = m.count ?? 1;
        const newCount = Math.max(1, currentCount + amount);
        return { ...m, count: newCount, present: true }; // se alterou count, assume presente de forma conveniente
      }
      return m;
    }));
  };

  const setStaffCount = (id: string | number, val: number) => {
    setStaff(prev => prev.map(m => {
      if (m.id === id) {
        return { ...m, count: Math.max(1, val), present: true };
      }
      return m;
    }));
  };

  const addNewStaffMember = () => {
    const name = newStaffName.trim();
    if (!name) return;
    
    const newItem: StaffMember = {
      id: "custom_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name: name,
      role: activeStaffTab,
      present: true, // já marca como presente
      count: activeStaffTab === "prestador" ? 1 : undefined
    };

    setStaff(prev => [...prev, newItem]);
    setNewStaffName("");
    triggerToast("👤 Integrante adicionado e presente!", "success");
  };

  const deleteStaffMember = (id: string | number, e: React.MouseEvent) => {
    e.stopPropagation(); // Impede de ativar o toggle de presença ao excluir
    setStaff(prev => prev.filter(m => m.id !== id));
    triggerToast("Integrante removido.", "normal");
  };

  // --- Regra 3: Processamento e Captura de Fotos ---
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    triggerToast("🔄 Redimensionando imagens...", "normal");

    Array.from(files).forEach((fileObj, index) => {
      const file = fileObj as File;
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (!evt.target?.result) return;
        const img = new Image();
        img.src = evt.target.result as string;

        img.onload = () => {
          // Otimiza renderização limitando tamanho máximo da imagem no PDF
          const canvas = document.createElement("canvas");
          const maxDimension = 900;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxDimension) {
              height *= maxDimension / width;
              width = maxDimension;
            }
          } else {
            if (height > maxDimension) {
              width *= maxDimension / height;
              height = maxDimension;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          // Gera base64 compactado leve
          const compressed = canvas.toDataURL("image/jpeg", 0.85);

          setPhotos(prev => [
            ...prev,
            {
              id: "photo_" + Date.now() + "_" + index + "_" + Math.floor(Math.random() * 100),
              base64: compressed,
              caption: ""
            }
          ]);

          if (index === files.length - 1) {
            triggerToast("📸 Imagens processadas e anexadas!", "success");
          }
        };
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (id: string) => {
    setPhotos(prev => prev.filter(p => p.id !== id));
    triggerToast("Foto removida.", "normal");
  };

  const updatePhotoCaption = (id: string, text: string) => {
    setPhotos(prev => prev.map(p => p.id === id ? { ...p, caption: text } : p));
  };

  // --- Preencher conteúdo no modelo oculto para PDF ---
  const buildPdfMarkupAndSave = (isDownload: boolean) => {
    // Busca os dados atuais
    const presentes = staff.filter(m => m.present);
    const ausentes = staff.filter(m => !m.present);
    const dataAtualString = new Date().toLocaleDateString("pt-BR");

    // Provedor html2pdf configurado globalmente no index.html
    const html2pdf = (window as any).html2pdf;

    if (!html2pdf) {
      triggerToast("Erro: Biblioteca pdf indisponível no momento.", "error");
      return Promise.reject("html2pdf library non-existent");
    }

    // Criamos um contêiner temporário que vai renderizar o relatório de forma requintada
    const container = document.createElement("div");
    container.style.width = "750px";
    container.style.padding = "35px";
    container.style.background = "#ffffff";
    container.style.color = "#1e293b";
    container.style.fontFamily = "'Inter', sans-serif";

    // Criando estrutura HTML idêntica à do pure-index.html para o PDF exportado
    container.innerHTML = `
      <!-- Cabeçalho -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #f59e0b; padding-bottom: 16px; margin-bottom: 24px;">
        <div>
          <h1 style="font-size: 24px; font-weight: 800; text-transform: uppercase; margin: 0; color: #0f172a; tracking: -0.05em;">DIÁRIO DE OBRA</h1>
          <p style="font-size: 13px; font-weight: 600; color: #d97706; margin: 4px 0 0 0;">Relatório de Atividades e Presenças</p>
        </div>
        <div style="text-align: right;">
          <p style="font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; margin: 0;">Data do Diário</p>
          <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 4px 0 0 0; border: 2px solid #0f172a; padding: 4px 12px; border-radius: 6px; background: #f8fafc; display: inline-block;">${dataAtualString}</p>
        </div>
      </div>

      <!-- Dados Gerais -->
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; margin-bottom: 24px;">
        <div>
          <strong style="display: block; font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: 800;">Responsável Técnico</strong>
          <span style="font-size: 13px; font-weight: 700; color: #1e293b;">${author || "Não informado"}</span>
        </div>
        <div>
          <strong style="display: block; font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: 800;">Nome / Localização</strong>
          <span style="font-size: 13px; font-weight: 700; color: #1e293b;">${locationName || "Não informado"}</span>
        </div>
        <div>
          <strong style="display: block; font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: 800;">Condição de Clima</strong>
          <span style="font-size: 13px; font-weight: 700; color: #d97706;">☀️ ${weather}</span>
        </div>
      </div>

      <!-- Controle de Presença -->
      <div style="margin-bottom: 24px;">
        <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; background: #0f172a; color: white; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; letter-spacing: 0.05em;">1. Controle de Presença Diária</h2>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px;">
          <div>
            <h3 style="font-size: 11px; font-weight: 900; text-transform: uppercase; color: #10b981; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Equipe Presente</h3>
            <ul style="font-size: 12px; margin: 0; padding-left: 20px; color: #1e293b; line-height: 1.6;">
              ${presentes.length > 0 
                ? presentes.map(p => {
                    const roleLabel = p.role === "colab" ? "Equipe Pro" : p.role === "diarista" ? "Diária" : "Prestador";
                    const countSuffix = p.role === "prestador" ? ` (Qtd: <strong>${p.count ?? 1}</strong>)` : "";
                    return `<li><strong>${p.name}</strong> <span style="font-size: 9px; background: #d1fae5; color: #065f46; font-weight: 900; padding: 1px 4px; border-radius: 4px; text-transform: uppercase;">${roleLabel}</span>${countSuffix}</li>`;
                  }).join("")
                : `<li style="font-style: italic; color: #94a3b8;">Nenhum profissional presente hoje.</li>`
              }
            </ul>
          </div>
          <div>
            <h3 style="font-size: 11px; font-weight: 900; text-transform: uppercase; color: #ef4444; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">Ausentes</h3>
            <ul style="font-size: 12px; margin: 0; padding-left: 20px; color: #94a3b8; line-height: 1.6;">
              ${ausentes.length > 0
                ? ausentes.map(p => {
                    const roleLabel = p.role === "colab" ? "Equipe Pro" : p.role === "diarista" ? "Diária" : "Prestador";
                    return `<li>${p.name} <span style="font-size: 8px; color: #94a3b8;">(${roleLabel})</span></li>`;
                  }).join("")
                : `<li style="font-style: italic; color: #cbd5e1;">Todos os integrantes presentes.</li>`
              }
            </ul>
          </div>
        </div>
      </div>

      <!-- Relato das Atividades -->
      <div style="margin-bottom: 24px;">
        <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; background: #0f172a; color: white; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; letter-spacing: 0.05em;">2. Relato Detalhado das Atividades</h2>
        <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; min-height: 120px; background: white;">
          <p style="font-size: 13px; color: #334155; line-height: 1.6; white-space: pre-wrap; margin: 0;">
            ${description || "Nenhum resumo detalhado das atividades de hoje foi anexado a este diário."}
          </p>
        </div>
      </div>

      <!-- Registro Fotográfico (Cortes para garantir bom fluxo no PDF) -->
      <div style="page-break-before: always; margin-top: 30px;">
        <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; background: #0f172a; color: white; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; letter-spacing: 0.05em;">3. Anexos / Registro Fotográfico</h2>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          ${photos.length > 0 
            ? photos.map(p => `
                <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 8px; background: #f8fafc; display: flex; flex-direction: column;">
                  <div style="height: 160px; overflow: hidden; border-radius: 8px; background: #000; display: flex; align-items: center; justify-content: center;">
                    <img src="${p.base64}" style="width: 100%; height: 100%; object-cover: cover;" />
                  </div>
                  <p style="font-size: 11px; font-style: italic; color: #475569; text-align: center; margin-top: 8px; margin-bottom: 0;">
                    📸 ${p.caption || "Anexo fotográfico de acompanhamento diário."}
                  </p>
                </div>
              `).join("")
            : `<div style="grid-column: span 2; text-align: center; padding: 32px; border: 2px dashed #cbd5e1; border-radius: 12px; font-size: 12px; color: #94a3b8;">Nenhum registro fotográfico foi incorporado a este formulário.</div>`
          }
        </div>
      </div>

      <!-- Assinaturas -->
      <div style="margin-top: 60px; padding-top: 24px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: 1fr 1fr; gap: 40px;">
        <div style="text-align: center;">
          <div style="border-bottom: 1px solid #94a3b8; height: 35px; width: 100%;"></div>
          <p style="font-size: 10px; text-transform: uppercase; font-weight: bold; color: #64748b; margin-top: 8px; margin-bottom: 0;">Visto Operacional / Almoxarifado</p>
        </div>
        <div style="text-align: center;">
          <div style="border-bottom: 1px solid #94a3b8; height: 35px; width: 100%; display: flex; align-items: flex-end; justify-content: center; font-size: 12px; font-style: italic; color: #64748b;">${author}</div>
          <p style="font-size: 10px; text-transform: uppercase; font-weight: bold; color: #64748b; margin-top: 8px; margin-bottom: 0;">Assinatura Engenheiro / Responsável</p>
        </div>
      </div>
    `;

    const localDate = new Date().toISOString().slice(0, 10);
    const opts = {
      margin: [10, 10, 10, 10],
      filename: `Relat_Diario_${locationName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${localDate}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 1.8, useCORS: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    };

    if (isDownload) {
      triggerToast("💾 Compilando PDF e iniciando download...", "normal");
      return html2pdf().set(opts).from(container).save()
        .then(() => {
          triggerToast("🎉 PDF baixado com sucesso!", "success");
        })
        .catch((err: any) => {
          console.error(err);
          triggerToast("Falha ao exportar PDF local.", "error");
        });
    } else {
      // Retorna dataURIstring em base64 para upload
      return html2pdf().set(opts).from(container).outputPdf("datauristring");
    }
  };

  // --- Função 4: Botão Gerar PDF Local ---
  const handlePdfDownload = () => {
    buildPdfMarkupAndSave(true);
  };

  // Limpeza Completa de Formulário
  const resetForm = () => {
    const confirmation = window.confirm("Deseja realmente apagar os lançamentos deste diário de hoje?");
    if (confirmation) {
      setStaff(INITIAL_STAFF);
      setWeather("Ensolarado");
      setDescription("");
      setPhotos([]);
      triggerToast("🧹 Todo o formulário foi limpo com êxito!", "success");
    }
  };

  // Assistência de auto-descrição de teste para o cliente simular com requinte
  const pasteMockReport = () => {
    setDescription(
      `Concluídos os trabalhos de revestimento cerâmico na parede lateral do bloco B (ambientes dos banheiros). Realizada limpeza geral para assentamento de rodapés.\n\nRecebido carregamento de material: 45 sacos de cimento Portland CP-II. Recebimento OK sem divergências na guia fiscal.\n\nEquipe de hidráulica iniciou furação de prumadas no 3º andar. Sem acidentes ou intercorrências operacionais.`
    );
    triggerToast("📝 Modelo de descrição inserido!", "success");
  };

  // Total de presentes atual para renderização do crachá do simulador (contando equipe de prestadores de acordo com a quantidade de cada equipe)
  const countPresent = staff.reduce((acc, m) => {
    if (!m.present) return acc;
    if (m.role === "prestador") {
      return acc + (m.count ?? 1);
    }
    return acc + 1;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col items-center justify-center p-4 lg:p-8">
      
      {/* SEÇÃO 1: FORMULÁRIO DE SIMULAÇÃO MOBILE (LADO ESQUERDO) */}
      <div className="w-full flex-1 flex flex-col items-center justify-center bg-slate-950">
        
        {/* Banner Instrução Superior */}
        <div className="w-full max-w-[400px] text-center mb-4">
          <div className="inline-flex items-center space-x-2 bg-amber-500/10 text-amber-500 px-3 py-1 rounded-full text-xs font-semibold border border-amber-500/20 mb-2">
            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></span>
            <span>Simulador de Aparelho Móvel (Canteiro)</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">Teste o Aplicativo no Celular Virtual</h2>
          <p className="text-xs text-slate-400 mt-1">Preencha os dados abaixo, adicione fotos da câmera traseira e gere o diário em PDF!</p>
        </div>

        {/* --- SMARTPHONE MOCKUP FRAME --- */}
        <div id="phone-container-frame" className="relative w-full max-w-[400px] aspect-[9/19] max-h-[820px] min-h-[720px] rounded-[3rem] border-[10px] border-slate-800 bg-gray-50 shadow-2xl flex flex-col overflow-hidden ring-4 ring-slate-800/40">
          
          {/* Caixa do altofalante do celular */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-4.5 bg-slate-800 rounded-full z-50 flex items-center justify-center">
            <div className="w-12 h-1 bg-slate-700 rounded-full"></div>
            <div className="w-2 h-2 bg-slate-900 rounded-full ml-2"></div>
          </div>

          {/* Conteúdo da Tela do Celular (Scrollable) */}
          <div className="flex-1 overflow-y-auto no-scrollbar pt-6 pb-6 bg-slate-50 text-slate-800 flex flex-col">
            
            {/* Header Interno do Celular */}
            <header className="bg-slate-900 text-white px-4 py-3 shadow-md flex items-center justify-between sticky top-0 z-40">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-amber-500 rounded-lg text-slate-950">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h1 className="text-sm font-black tracking-tight leading-none text-white">Diário de Obra</h1>
                  <span className="text-[9px] text-amber-500 font-bold">Residencial Bella Vista</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[10px] bg-slate-800 border border-slate-700 text-amber-400 font-extrabold px-1.5 py-0.5 rounded">
                  {new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                </span>
              </div>
            </header>

            {/* Corpo interno da aplicação dentro do Celular */}
            <div className="p-3.5 space-y-4 flex-1">
              
              {/* IDENTIFICAÇÃO BÁSICA DO RELATÓRIO */}
              <div className="bg-white rounded-xl p-3 shadow-xs border border-slate-150 space-y-2.5">
                <div className="flex items-center space-x-1.5 border-b pb-1 border-slate-100">
                  <User className="h-4 w-4 text-amber-500" />
                  <span className="text-[11px] font-black uppercase text-slate-900 tracking-wider">Metadados da Obra</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Responsável Técnico:</label>
                    <input 
                      type="text" 
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="w-full px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-amber-500 focus:outline-none text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Nome da Obra:</label>
                    <input 
                      type="text" 
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      className="w-full px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-amber-500 focus:outline-none text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Clima preponderante:</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button 
                      onClick={() => setWeather("Ensolarado")}
                      className={`py-1 text-[10px] font-bold rounded flex items-center justify-center space-x-1 border transition-all ${weather === "Ensolarado" ? "bg-amber-100 border-amber-500 text-amber-800" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      <CloudSun className="h-3.5 w-3.5 text-amber-500" /> <span className="ml-1">Sol</span>
                    </button>
                    <button 
                      onClick={() => setWeather("Nublado")}
                      className={`py-1 text-[10px] font-bold rounded flex items-center justify-center space-x-1 border transition-all ${weather === "Nublado" ? "bg-amber-100 border-amber-500 text-amber-800" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      <Cloud className="h-3.5 w-3.5 text-slate-500" /> <span className="ml-1">Nublado</span>
                    </button>
                    <button 
                      onClick={() => setWeather("Chuvoso")}
                      className={`py-1 text-[10px] font-bold rounded flex items-center justify-center space-x-1 border transition-all ${weather === "Chuvoso" ? "bg-amber-100 border-amber-500 text-amber-800" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      <CloudRain className="h-3.5 w-3.5 text-blue-500" /> <span className="ml-1">Chuvas</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* REQUISITO 1: CONTROLE DE PRESENÇA */}
              <div className="bg-white rounded-xl p-3 shadow-xs border border-slate-150 space-y-3">
                <div className="flex justify-between items-center border-b pb-1 border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <ListTodo className="h-4 w-4 text-amber-500" />
                    <span className="text-[11px] font-black uppercase text-slate-900 tracking-wider">Controle de Presença</span>
                  </div>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.2 rounded-full">
                    {countPresent} presentes
                  </span>
                </div>

                {/* Seletor de Categorias interno */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                  <button 
                    onClick={() => setActiveStaffTab("colab")}
                    className={`flex-1 py-1 rounded transition-all ${activeStaffTab === "colab" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                  >
                    Equipe Pro
                  </button>
                  <button 
                    onClick={() => setActiveStaffTab("diarista")}
                    className={`flex-1 py-1 transition-all ${activeStaffTab === "diarista" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                  >
                    Diaristas
                  </button>
                  <button 
                    onClick={() => setActiveStaffTab("prestador")}
                    className={`flex-1 py-1 transition-all ${activeStaffTab === "prestador" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                  >
                    Prestadores
                  </button>
                </div>

                {/* Listagem com animação */}
                <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1 no-scrollbar text-xs">
                  {staff.filter(m => m.role === activeStaffTab).map((m) => (
                    <div 
                      key={m.id}
                      onClick={() => togglePresence(m.id)}
                      className={`flex justify-between items-center p-2 rounded-lg border transition-all cursor-pointer ${m.present ? 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-2xs' : 'bg-white border-slate-150 text-slate-700 hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center space-x-2 flex-1 min-w-0">
                        <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${m.present ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-slate-50 border-slate-350'}`}>
                          {m.present && <Check className="h-2.5 w-2.5 stroke-[4.5]" />}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-[11px] leading-tight select-none truncate">{m.name}</span>
                          {m.role === "prestador" && m.present && (
                            <span className="text-[9px] text-emerald-700 font-medium">Equipe com {m.count ?? 1} profissional(is)</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                        {m.role === "prestador" && m.present && (
                          <div className="flex items-center bg-emerald-100 border border-emerald-300 rounded-md overflow-hidden mr-1.5 shadow-2xs">
                            <button
                              onClick={(e) => { e.stopPropagation(); adjustStaffCount(m.id, -1); }}
                              className="px-1.5 py-0.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 transition-colors"
                              title="Diminuir"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              value={m.count ?? 1}
                              onChange={(e) => { e.stopPropagation(); setStaffCount(m.id, parseInt(e.target.value) || 1); }}
                              className="w-7 bg-white text-center text-[10px] font-bold text-emerald-950 focus:outline-none border-l border-r border-emerald-300 py-0.5"
                              min="1"
                            />
                            <button
                              onClick={(e) => { e.stopPropagation(); adjustStaffCount(m.id, 1); }}
                              className="px-1.5 py-0.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 transition-colors"
                              title="Aumentar"
                            >
                              +
                            </button>
                          </div>
                        )}

                        <span className={`text-[8px] font-bold uppercase tracking-wider ${m.present ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {m.present ? (m.role === "prestador" ? `${m.count ?? 1} Atuando` : 'Presente') : 'Ausente'}
                        </span>
                        
                        {/* Botão de Excluir membro personalizado */}
                        <button 
                          onClick={(e) => { e.stopPropagation(); deleteStaffMember(m.id, e); }}
                          className="p-1 hover:text-red-500 text-slate-300 transition-colors rounded"
                          title="Remover profissional"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {staff.filter(m => m.role === activeStaffTab).length === 0 && (
                    <div className="text-center py-4 text-[10px] text-slate-400">Nenhum profissional listador aqui.</div>
                  )}
                </div>

                {/* Campo rápido para inserir profissional */}
                <div className="flex space-x-1.5 pt-2 border-t border-slate-100">
                  <input 
                    type="text" 
                    placeholder="Adicionar nome..."
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addNewStaffMember()}
                    className="flex-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                  <button 
                    onClick={addNewStaffMember}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold px-2.5 py-1 rounded text-[11px] transition"
                  >
                    Novo
                  </button>
                </div>
              </div>

              {/* REQUISITO 2: RELATÓRIO DE ATIVIDADES --- */}
              <div className="bg-white rounded-xl p-3 shadow-xs border border-slate-150 space-y-2">
                <div className="flex justify-between items-center border-b pb-1 border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <FileText className="h-4 w-4 text-amber-500" />
                    <span className="text-[11px] font-black uppercase text-slate-900 tracking-wider">Atividades do Dia</span>
                  </div>
                  {/* Assistente de piloto */}
                  <button 
                    onClick={pasteMockReport}
                    className="text-[9px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-black border border-slate-200 transition"
                  >
                    Simular Relato
                  </button>
                </div>

                <div className="relative">
                  <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Escreva as atividades realizadas hoje (ex: concretagem, preparações, materiais recebidos...)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 leading-relaxed focus:ring-1 focus:ring-amber-500 focus:outline-none resize-none"
                  />
                </div>
              </div>

              {/* REQUISITO 3: CAMERA & REGISTRO FOTOGRÁFICO */}
              <div className="bg-white rounded-xl p-3 shadow-xs border border-slate-150 space-y-2.5">
                <div className="flex justify-between items-center border-b pb-1 border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <Camera className="h-4 w-4 text-amber-500" />
                    <span className="text-[11px] font-black uppercase text-slate-900 tracking-wider">Foto Registro</span>
                  </div>
                  <span className="text-[9px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.2 rounded-full">
                    {photos.length} fotos
                  </span>
                </div>

                {/* Input Invisível ativado por click */}
                <div className="border-2 border-dashed border-slate-200 bg-slate-50 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-100 transition relative">
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment" // Habilita câmera nativa no celular de verdade!
                    multiple
                    onChange={handlePhotoUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <Camera className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                  <span className="block text-[11px] font-black uppercase text-slate-800 tracking-tight">Utilizar Câmera Traseira</span>
                  <span className="block text-[8px] text-slate-400 tracking-normal mt-0.5">Capturar fotos instantâneas do canteiro de obras</span>
                </div>

                {/* Previews de Imagem */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1 no-scrollbar pt-1">
                    {photos.map(p => (
                      <div key={p.id} className="bg-white border rounded-lg overflow-hidden flex flex-col relative group">
                        <div className="h-16 bg-slate-950 flex items-center justify-center relative">
                          <img src={p.base64} className="w-full h-full object-cover" />
                          <button 
                            onClick={() => removePhoto(p.id)}
                            className="absolute top-1 right-1 bg-red-600/95 hover:bg-red-700 text-white rounded-full p-1 shadow-sm active:scale-95 transition"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        </div>
                        <div className="p-1">
                          <input 
                            type="text" 
                            placeholder="Legenda..."
                            value={p.caption}
                            onChange={(e) => updatePhotoCaption(p.id, e.target.value)}
                            className="w-full text-[9px] px-1 py-0.5 bg-slate-50 border border-slate-150 rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* REQUISITO 4 e 5: GERAÇÃO DE PDF & TRANSMISSÃO */}
              <div className="space-y-2 pt-1 border-t border-slate-150">
                <button 
                  onClick={handlePdfDownload}
                  className="w-full bg-amber-500 hover:bg-amber-600 font-bold py-2.5 rounded-xl shadow-xs text-xs text-slate-950 transition active:scale-[0.98] flex items-center justify-center space-x-1.5"
                >
                  <FileText className="h-4 w-4 text-slate-950 stroke-[2.5]" />
                  <span>BAIXAR RELATÓRIO PDF</span>
                </button>

                <button 
                  onClick={resetForm}
                  className="w-full border border-slate-200 text-slate-400 hover:text-red-500 py-1.5 rounded-lg text-[10px] uppercase font-bold tracking-wider hover:bg-red-50 text-center transition"
                >
                  🗑️ Limpar Informações de Hoje
                </button>
              </div>

            </div>

            {/* Toaster Embutido no Simulador */}
            <AnimatePresence>
              {toast && (
                <motion.div 
                  initial={{ translateY: 20, opacity: 0 }}
                  animate={{ translateY: 0, opacity: 1 }}
                  exit={{ translateY: -20, opacity: 0 }}
                  className={`absolute bottom-4 left-3.5 right-3.5 rounded-xl shadow-lg border p-3 flex items-center space-x-2 text-[11px] font-bold z-50 ${
                    toast.type === "success" 
                      ? "bg-emerald-550 border-emerald-500 text-white fill-white" 
                      : toast.type === "error" 
                        ? "bg-red-590 border-red-500 text-white" 
                        : "bg-slate-800 border-slate-700 text-amber-400"
                  }`}
                  style={{
                    backgroundColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#1e293b',
                    color: '#fff'
                  }}
                >
                  <CheckCircle2 className="h-4.5 w-4.5 text-white shrink-0" />
                  <span className="flex-1">{toast.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Botão circular de Home físico do celular virtual */}
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-24 h-1.5 bg-slate-800 rounded-full"></div>
        </div>

      </div>

      {/* Informações adicionais do rodapé */}
      <div className="w-full text-center text-[10px] text-slate-600 select-none mt-8">
        <p>© {new Date().getFullYear()} - Sistema Móvel de Diários de Obra. Desenvolvido para canteiros.</p>
      </div>

    </div>
  );
}

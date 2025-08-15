import { useState } from "react";
import axios from "axios";

function App() {
  const [enderecos, setEnderecos] = useState("");

  const buscar = async () => {
    const linhas = enderecos
      .split("\n")
      .map((linha) => linha.trim())
      .filter((linha) => linha.length > 0);

    if (linhas.length === 0) return alert("Digite pelo menos um endereço");

    for (const endereco of linhas) {
      try {
        const res = await axios.post("http://localhost:5000/buscar", {
          endereco,
        });
        console.log(`📍 Resultado para "${endereco}":`, res.data);
      } catch (err) {
        console.error(`❌ Erro ao buscar "${endereco}":`, err);
      }
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Buscar locais no Google Places</h1>
      <textarea
        placeholder="Digite um endereço por linha"
        value={enderecos}
        onChange={(e) => setEnderecos(e.target.value)}
        rows={10}
        style={{ width: "600px", padding: "8px", resize: "vertical" }}
      />

      <br />
      <button onClick={buscar} style={{ marginTop: 10, padding: "8px 12px" }}>
        Buscar todos
      </button>
    </div>
  );
}

export default App;

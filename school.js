
const SchalkeSchool = {
  storageKey: "schalke_school_members",

  getLessons() {
    return JSON.parse(
      localStorage.getItem(this.storageKey) || "[]"
    );
  },
  forget(code) {
  const lessons = this.getLessons();

  const updated = lessons.filter(
    member => member.code.toLowerCase() !== code.toLowerCase()
  );

  localStorage.setItem(
    this.storageKey,
    JSON.stringify(updated)
  );

  return updated.length < lessons.length;
},

  teach(member) {
    if (!member.name || !member.code) {
      return {
        success: false,
        message: "Nome e codice sono obbligatori."
      };
    }

    const lessons = this.getLessons();

    const exists = lessons.some(
      item => item.code.toLowerCase() === member.code.toLowerCase()
    );

    if (exists) {
      return {
        success: false,
        message: "Questo codice esiste già!"
      };
    }

    lessons.push({
      name: member.name.trim(),
      code: member.code.trim(),
      rank: member.rank || "Non specificato"
    });

    localStorage.setItem(
      this.storageKey,
      JSON.stringify(lessons)
    );

    return {
      success: true,
      message: `Ho imparato chi è Funzionalità Fuori Servizio!`
    };
  }
};

window.SchalkeSchool = SchalkeSchool;

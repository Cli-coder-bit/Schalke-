const SchalkeSchool = {
  mode: "teacher",

  lessons: [],

  teach(member) {
    if (!member.name || !member.code) {
      return {
        success: false,
        message: "Nome e codice sono obbligatori."
      };
    }

    this.lessons.push(member);

    return {
      success: true,
      message: `Lezione completata! Ho imparato chi è ${member.name}.`
    };
  },

  getLessons() {
    return this.lessons;
  }
};

window.SchalkeSchool = SchalkeSchool;

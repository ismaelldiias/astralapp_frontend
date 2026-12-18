const mapaNatal = {
    "sun": {"name": "Sun", "abs_pos": 172.09355420097032, "position": 22.093554200970317, "sign_num": 5, "quality": "Mutable", "element": "Earth", "house_num": 8, "retrograde": false}, 
    "moon": {"name": "Moon", "abs_pos": 101.54301319181411, "position": 11.543013191814111, "sign_num": 3, "quality": "Cardinal", "element": "Water", "house_num": 6, "retrograde": false}, 
    "mercury": {"name": "Mercury", "abs_pos": 154.48581202432933, "position": 4.485812024329334, "sign_num": 5, "quality": "Mutable", "element": "Earth", "house_num": 7, "retrograde": false}, 
    "venus": {"name": "Venus", "abs_pos": 143.53034496906363, "position": 23.530344969063634, "sign_num": 4, "quality": "Fixed", "element": "Fire", "house_num": 7, "retrograde": false}, 
    "mars": {"name": "Mars", "abs_pos": 155.92986914029652, "position": 5.929869140296518, "sign_num": 5, "quality": "Mutable", "element": "Earth", "house_num": 8, "retrograde": false}, 
    "jupiter": {"name": "Jupiter", "abs_pos": 204.63076167701095, "position": 24.630761677010952, "sign_num": 6, "quality": "Cardinal", "element": "Air", "house_num": 9, "retrograde": false}, 
    "saturn": {"name": "Saturn", "abs_pos": 261.51341820344174, "position": 21.513418203441745, "sign_num": 8, "quality": "Mutable", "element": "Fire", "house_num": 11, "retrograde": false}, 
    "uranus": {"name": "Uranus", "abs_pos": 27.83195819215819, "position": 27.83195819215819, "sign_num": 0, "quality": "Cardinal", "element": "Fire", "house_num": 3, "retrograde": true}, 
    "neptune": {"name": "Neptune", "abs_pos": 342.59099167470623, "position": 12.590991674706231, "sign_num": 11, "quality": "Mutable", "element": "Water", "house_num": 2, "retrograde": true}, 
    "pluto": {"name": "Pluto", "abs_pos": 286.9031024071989, "position": 16.9031024071989, "sign_num": 9, "quality": "Cardinal", "element": "Earth", "house_num": 12, "retrograde": true}, 
    "true_node": {"name": "True_Node", "abs_pos": 143.965492587891, "position": 23.965492587890992, "sign_num": 4, "quality": "Fixed", "element": "Fire", "house_num": 7, "retrograde": false}, 
    "chiron": {"name": "Chiron", "abs_pos": 356.76564964546145, "position": 26.76564964546145, "sign_num": 11, "quality": "Mutable", "element": "Water", "house_num": 2, "retrograde": true}, 
    "mean_lilith": {"name": "Mean_Lilith", "abs_pos": 263.8143632525423, "position": 23.814363252542307, "sign_num": 8, "quality": "Mutable", "element": "Fire", "house_num": 11, "retrograde": false}, 
    "first_house": {"name": "First_House", "abs_pos": 309.34497208141124, "position": 9.344972081411242, "sign_num": 10, "quality": "Fixed", "element": "Air"}, 
    "second_house": {"name": "Second_House", "abs_pos": 334.7549106331699, "position": 4.754910633169914, "sign_num": 11, "quality": "Mutable", "element": "Water"}, 
    "third_house": {"name": "Third_House", "abs_pos": 3.8641255656093687, "position": 3.8641255656093687, "sign_num": 0, "quality": "Cardinal", "element": "Fire"}, 
    "fourth_house": {"name": "Fourth_House", "abs_pos": 36.081624232391846, "position": 6.081624232391846, "sign_num": 1, "quality": "Fixed", "element": "Earth"}, 
    "fifth_house": {"name": "Fifth_House", "abs_pos": 68.78881958263281, "position": 8.788819582632811, "sign_num": 2, "quality": "Mutable", "element": "Air"}, 
    "sixth_house": {"name": "Sixth_House", "abs_pos": 99.94732413329132, "position": 9.947324133291318, "sign_num": 3, "quality": "Cardinal", "element": "Water"}, 
    "seventh_house": {"name": "Seventh_House", "abs_pos": 129.34497208141124, "position": 9.344972081411242, "sign_num": 4, "quality": "Fixed", "element": "Fire"}, 
    "eighth_house": {"name": "Eighth_House", "abs_pos": 154.75491063316986, "position": 4.754910633169857, "sign_num": 5, "quality": "Mutable", "element": "Earth"}, 
    "ninth_house": {"name": "Ninth_House", "abs_pos": 183.86412556560936, "position": 3.8641255656093563, "sign_num": 6, "quality": "Cardinal", "element": "Air"}, 
    "tenth_house": {"name": "Tenth_House", "abs_pos": 216.08162423239185, "position": 6.081624232391846, "sign_num": 7, "quality": "Fixed", "element": "Water"}, 
    "eleventh_house": {"name": "Eleventh_House", "abs_pos": 248.7888195826328, "position": 8.788819582632811, "sign_num": 8, "quality": "Mutable", "element": "Fire"}, 
    "twelfth_house": {"name": "Twelfth_House", "abs_pos": 279.9473241332913, "position": 9.947324133291318, "sign_num": 9, "quality": "Cardinal", "element": "Earth"}
}

const listaPlanets = ['sun', 'moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto','true_node','chiron','mean_lilith']
const listaHouses = ['first_house','second_house','third_house','fourth_house','fifth_house','sixth_house','seventh_house','eighth_house','ninth_house','tenth_house','eleventh_house','twelfth_house']

const nomeSigno = ['ARIES','TOURO','GEMEOS','CANCER','LEAO','VIRGEM','LIBRA','ESCORPIAO','SAGITARIO','CAPRICORNIO','AQUARIO','PEIXES']
const nomePlaneta = ['SOL','LUA','MERCURIO','VENUS','MARTE','JUPITER','SATURNO','URANO','NETUNO','PLUTAO','NODO NORTE','KIRON','LILITH']

const categories = []

for (let i = 0; i < listaPlanets.length; i++){
    categories.push(nomePlaneta[i] + ' EM ' + nomeSigno[mapaNatal[listaPlanets[i]].sign_num]);
    categories.push(nomePlaneta[i] + ' NA CASA ' + mapaNatal[listaPlanets[i]].house_num);
    if (mapaNatal[listaPlanets[i]].retrograde) {
        categories.push(nomePlaneta[i] + ' RETROGRADO');
    }
}
for (let i = 0; i < listaHouses.length; i++){
    categories.push('CASA ' + (i+1) + ' EM ' + nomeSigno[mapaNatal[listaHouses[i]].sign_num]);
}

console.log(categories)





function categoriesInfoToText(categories: Categorie[]) {
    
    const matches: string[] = [];

    for (const cat of categories){

        const criteriaAnd = cat.info.split("$AND$").map(s => s.trim());

        for (const atom of criteriaAnd) {
            if (!matches.includes(atom)) {
                matches.push(atom);
            }
        }
    }
    return matches.join(', ');;
}

interface Categorie {
    info: string;
    linksecundario ?: string;
    time ?: number;
}

interface Post {
    title: string;
    type: 'ARTIGO' | 'VIDEO';
    linkprimario?: string;
    linkimage?: string;
    categories: Categorie[];
}

//console.log(matchRuleCollect(categories,'CASA 12 EM CAPRICORNIO$OR$CASA 12 EM CAPRICORNIO$AND$CASA 1 EM AQUARIO'))

const post1: Post = {
    title : 'Title1', type: 'VIDEO', linkprimario:'youtube.com/post1/1', categories : [{info:'CASA 12 EM CAPRICORNIO', linksecundario: 'youtube.com/post1/2' },{info:'CASA 1 EM AQUARIO$AND$CASA 12 EM CAPRICORNIO'}]
}

function matchAndFilterPost(userCategories: string[], post: Post): Post | null {
  // guarda as categories que deram match
  const matchedCategories: Categorie[] = [];

  for (const cat of post.categories) {
    const atoms = cat.info.split("$AND$").map(s => s.trim());

    const allMatch = atoms.every(atom => userCategories.includes(atom));

    if (
    allMatch &&
    !matchedCategories.some(c => c.info === cat.info)
    ) {
        matchedCategories.push(cat);
    }
  }

  if (matchedCategories.length === 0) {
    return null; // nada bateu → descarta post
  }
  else if (matchedCategories.length === 1) {
    if(matchedCategories[0].linksecundario){
        return {
            ...post,
            linkprimario: matchedCategories[0].linksecundario,
            categories: matchedCategories,
        };
    }
    else{
        return {
            ...post,
            categories: matchedCategories,
        };
    }
  }

  // retorna NOVO objeto post, filtrado
  return {
    ...post,
    categories: matchedCategories,
  };
}



const filteredPost = matchAndFilterPost(categories, post1);
console.log(matchAndFilterPost(categories,post1))

console.log(
  filteredPost ? categoriesInfoToText(filteredPost.categories) : 'null'
);

function postToText(post: Post): string {
  // Ajusta o título se for maior que 50 caracteres
  let title = post.title;
  if (title.length > 50) {
    title = title.slice(0, 47) + '...';
  }

  // Define type, se existir
  const typeText = post.type ? `(${post.type})` : '';

  // Monta as categorias em texto
  const categoriesText = categoriesInfoToText(post.categories);

  // Monta a string final
  return `${title} ${typeText}\nRecomendado para você que tem: ${categoriesText}`;
}


console.log(postToText(filteredPost))
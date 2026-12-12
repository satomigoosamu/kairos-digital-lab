'use strict';
const deckImages={"lovers":"./plates/lovers.webp","hermit":"./plates/hermit.webp","fool":"./plates/fool.webp","magician":"./plates/magician.webp","priestess":"./plates/priestess.webp","empress":"./plates/empress.webp","emperor":"./plates/emperor.webp","hierophant":"./plates/hierophant.webp","chariot":"./plates/chariot.webp","strength":"./plates/strength.webp","wands":"./plates/wands.webp","cups":"./plates/cups.webp","swords":"./plates/swords.webp","coins":"./plates/coins.webp","wheel":"./plates/wheel.webp","justice":"./plates/justice.webp","hanged":"./plates/hanged.webp","death":"./plates/death.webp","temperance":"./plates/temperance.webp","devil":"./plates/devil.webp","tower":"./plates/tower.webp","star":"./plates/star.webp","moon":"./plates/moon.webp","sun":"./plates/sun.webp","judgement":"./plates/judgement.webp","world":"./plates/world.webp","w02":"./plates/w02.webp","w03":"./plates/w03.webp","c02":"./plates/c02.webp","c03":"./plates/c03.webp","s02":"./plates/s02.webp","s03":"./plates/s03.webp","p02":"./plates/p02.webp","p03":"./plates/p03.webp","w04":"./plates/w04.webp","w05":"./plates/w05.webp","c04":"./plates/c04.webp","c05":"./plates/c05.webp","s04":"./plates/s04.webp","s05":"./plates/s05.webp","p04":"./plates/p04.webp","p05":"./plates/p05.webp","w06":"./plates/w06.webp","w07":"./plates/w07.webp","c06":"./plates/c06.webp","c07":"./plates/c07.webp","s06":"./plates/s06.webp","s07":"./plates/s07.webp","p06":"./plates/p06.webp","p07":"./plates/p07.webp","w08":"./plates/w08.webp","w09":"./plates/w09.webp","c08":"./plates/c08.webp","c09":"./plates/c09.webp","s08":"./plates/s08.webp","s09":"./plates/s09.webp","p08":"./plates/p08.webp","p09":"./plates/p09.webp","w10":"./plates/w10.webp","w11":"./plates/w11.webp","c10":"./plates/c10.webp","c11":"./plates/c11.webp","s10":"./plates/s10.webp","s11":"./plates/s11.webp","p10":"./plates/p10.webp","p11":"./plates/p11.webp","w12":"./plates/w12.webp","w13":"./plates/w13.webp","w14":"./plates/w14.webp","c12":"./plates/c12.webp","c13":"./plates/c13.webp","c14":"./plates/c14.webp","s12":"./plates/s12.webp","s13":"./plates/s13.webp","s14":"./plates/s14.webp","p12":"./plates/p12.webp","p13":"./plates/p13.webp","p14":"./plates/p14.webp"};
const get=id=>document.getElementById(id);
const card=get('card'), sheen=card.querySelector('.sheen'), back=get('back'), front=get('front'), fx=get('fx'), flip=get('flip'), pause=get('pause'), status=get('status'), ctx=fx.getContext('2d');
const W=520,H=780, reduce=matchMedia('(prefers-reduced-motion: reduce)');
let shown=false,busy=false,running=true,raf=0,t=0,last=0,aimX=0,aimY=0,px=0,py=0,point=false,down=null,skipClick=false,showTime=-10;
const smoke=new Image();smoke.src='data:image/webp;base64,UklGRjIrAABXRUJQVlA4TCUrAAAv38E2EBkFbSQpOXra9W/44C1E9H8C5NsAZiQAwqGIciz7I7aCwoiI5KGqMt5FRP/DOgratmGS8me9CyEiJoDXFB0yK2QrZo0yBrAvvW9JkixJkmxr/v9r1j+qmnlk5WXu0/jIb7ne6CkAhnZIBSRE/N/MBEBxI0mQ9P93V/fszOwtNwx4rGlETIBvSZIsSZJsa/7/t9UiKmvfH3GfSwGdS4Pq0zDUy0CEwrZtkNK2/+8FaQL+DfzL///y/7/8/3+Y/n9z+zf+z6lvL7vtP4e+n74y9p8/3z7vxYj9J8+92463YWL/ufK9L8i90dFlCAv7T5Nv7UWXPOfaLsGIif2nxDf2bl7mzMd5Hyamy/6T4Pvh7MW8Dvmw4yvDgtFD/xfe97cvb6+IsKe87DJkECYv11f/V0f2i/n+dvYlo70I8riIjmEdYTqYvB9hov+rIsh+KWfusVfNh8nZsHy4Q97mC0csi/4vhzy3X8b3EXSgp/k0Lwex7MV9usTo1lOYLMui/3PXJ6/br+Hby9BxHdoHOddx5ssXGjGRYWHEsizf/Z+2/ND2Szg7QtAxmcd2BGG6XddXvA5a0CCTZVnr+Hn/zsrvMY8h90x70IF86V5lHeuWBS2fMVmWZa31i9hlDxHGHnqxL+vWbexPJT+8/XQ7zhBBGA1N5pqzh17Ym9WOdmlZXg8tyzKttZ+GMGEyDU0m7EXG3oWMsNvz/jyCLvsq7Wf7OHJt0DR69/w0sodMx5yt1bAWRqxlGc0vRzBytsU8Z/J2HofQZGLI3r3eH0HOPO7SsTe/wj2N5Atzz8sR3WKyC7keS+5rmGbCMjGYJtiR5/wbwVA+X2vH/g0xWRbLOdmL9Sb2e8s9X5u9aD9TB7o8duypoSPPE3qVyQTtYBq6mHPOtZxzLpZzHa+XWe5hvcCcjViWxTrM2+Xlov2uOp6P2Ce0p5/4+xs6zpDkbJpG0LvlPGL+Tv7OspwNy3Kf5zW/3mGylrWjN8zLJqbbWs7Jl07DsibnLrHabymvQ677RPvZvn117k2T+/Ey7/5OIn8xjWU5d3u9sIb543vTtIbWNDFhecw0WabRTIM1b2Me2y3sN5GzJ+R5H/z0g0JHxwhiNHnZq3sSdPvrPo/NOXtoc47GtJ+a1m7zYWthnmMIopFpLEaDNdNcd2Su8zLIfgchb/Px3rRfAAV5HzL5MHsKydPf/fXYGBYxs3ZTxzDnGiO0VjTGjo6W5hyLlutExGSwYK6DsUbHXIfRCGHZ39Oxp5BrN/SwS/b0sz+gXEPHvXnuQgyRSM6/E0RmsNyHed6hOcd8t9bQWLZGI0JjLGeL0SHXue+4DnOd5pq5DoKcWehPyce55p73c2YP7bKfhF1yVjB60otrhqBP5O8h93m5Zlg032vM92Ja01yHxWS5Zo0l1sg1Z/N+zPOcc2bOeRkdFrnYHxBdduSeez7f8YsNyj3X6fjCPEZ0yfydMw25jzEfz+digmlrPhsGE6wLFg3yumPZm2Vej2k0MmdrQcjkA6Gvinyal/nSHe3ni44hZ5WX09Fe7RKCkOLv9CRomM3jtG5rx5qcLZdh5lxjua9jQut4nQnD6FjD6MEwTIYg6YG8bEVmm94W0TG6vP6ie/u5ijwPclYYOSN7wZLkHiV6oUWaMbYsz9Ga70WwNoPMddqDHVnusW6N5lyLHc3cC2MeF0KQF5+2WC9CozclH4a9CfugHY/7Ob4Rengu12FZnncLKdpF0cNEzkZsZi3211prhlyttQg2Y1jMuax1G0LHyOt2WKODFw7GbhEhgvz4FhHRQz1Jugx53o/4HTYsX7gQkRHKtYW01oLBYq3JcyMzZzDMQgvLdQ2mQZbr0JERi8XEnJOXw5AIUeRlLxrnjkjqkcSOFDGPYRjyaxr2MOwLrvnCCLnmurXGEIk1puPeYi1EY7AYrTUYmtyXYdo6rjvQCA1aco6mabTLYEjk7Iie6AuOoCtJdV9fMQy5D8sP2WW3/QSzebmvyPMeQmIt92DNc5pzzuiikXYTZpgGrWYN0a1h+P+M0LBpLQ26tHy6v7N2YLIku+iIdukrjhkiSVrfVQUjSZi5hjGPh33BnHOdn74Xowu6YR9g3dZagy5Y1DJsMJnFiDTMLOvQxAxjzRnSIlha1DA7zrXZT01rsSAsls/kc1g+GywslvWxWNYgn/Vn5lxGrOU7JjNa3dmFLPM3rnnsk7l3aE0j1zWvG7QsMwaD+U5rR8Mgvx1jLGiR0ILyvQbTmK19BGsIMrTmDPnlso7PNTGy/HaZljNWf2IMzXdDRyMmhJ4Issxrv1/1wcJ89HpyJmgxHdYxNFZ+OczMX5yfp+kY/TDnWNNoiZbWsZrMmnONZZa/mh/n5wV9LTSx1sLy9+Zs+mtjYWjOWH4ZIuiWfMm396E3Jm9f7fYyucc6MDKDTZa1NcOa/WbNsGj5cayFsIa1Za1pbynStNEwMdZgtH4R2mEfo5EfW9AIDfbVR0zsiNbxR8fyvXXkL4fQPZlBlnnlN/QGoWPBLh153LsdSVprwjowmJFpa6xhW2Pp2GYQrfU11lryvWaYz6VKDRaGNT/O8heDFlu2TIPRghaRz8zPX5+DfKZl/bWZyAwmpP0QhBDRB8u87ht5H+S6g7BezT6jWFrW8rhmMGgMxrD5/TY72luLwUz0k2HGupEcwppzfh6032UtGgzD+mERcgZBYwjRjs81BS37KxuhwUzk5+WM0CY3ZmaZ57+d0W1y5tOJ9WJm9jCGQq4tL4e1JUZjmGH2ETMzGi0W7dAKYh/DGtPSpx/nc+34k6O1rH3Nj5OzFUss+XFNSzS/XRCavzqDLOZcSGutabESJXTlyHaVx7+dkceceT3EYtHTjH3SnK1lLdNcp1kw1mDG2jGZOeccTcsKrWUfDGsNkqToYBqD1UJYYwyDZVj21Ui+08jPLX+xn35uPvvFda7lly3frWmttcvIzXnJtzOi28jLHc+LRZjbsMuZ2qFluc7LZofWzDTWfM85ZhjmrLR8j7HmnJikpESW2zBnEjRm5mJjWppzeGgdOYP1IbLMWpqwH1prDClsDWvt6EM+s5bPLDLyVJ7+dkbkntfz4UQeZ2Y7nqMdsqx53eTnYY1pGvshZmzsIyX5HGNrTZM5k6JSk2HWkDxomrmubWZ4I2ZBEbG0lmUfSdrMZ03LPlhjDRFZsxgLSSNYvhshkuTerJ+7RoSOoWO+dKGb2TEfrB2ExcLQYj99znKuMY3m3A4zpMrnHFtrWTChJaWSYbAlibTMXJvNtYZiMEUi3y2MUXvSmK0VWZNhGSyT/NwMloR8LmiNI2Tk01b7x76PiMg1j+0yvbI+sM9Gk3MZDWFJx74m9sFgsTDGDEai5pxhFjHCWll5CIJZa0mtsWY2m5l1jNacJZ8dMrGGt4JZo0XWfM/35MxEg0EoQwsaWsuI5KO87Mw/cGHd8sOwTCzncm/Njqyhm/WxzBrN92B+vQzWfIdg0SZnVlmtYYhBM4z5eSzWdJx16CBo+bnFnMtqTeZ7+Z7vVnM2aQStORskH3R2edn38bIfYGEh5PlL5HFksdZNS3O2rDX5cZgfmzDZsh0zzOeSpmjRxoyhVY/WrLVhzRbTtJBhRhNa2BEiiGBZ06R1M2g159A6NhtF9LEgZ0OmOTMiWVzMjT3y7Svbq3Y0JpYIYT+keR655rljWsuPMebXrcVow53BwmjkId7eZmaz2Sqvyjlj5jZmESJ7MzOrpTXfEbWE0jA3pLUua4qYOROba1Dlt/lsNJrWmpFrnY7c+8y1Tz5v7hNE7rvMFzRhWB6zmkY7NBoi02ANHVqstXHHzBhC0R7KOdtmM1b1Sl82MzPWoFa8sZlFy3frkDN5CNsaRTNbCznHSJrNtVT0FSw0Wab5MSMX5MEe+L58vHdjXi5nnvdkb0LzeQuZ+zQhn7GMpjkjWzM2c838mEitIOvDtkFe/utJW8bM3GbORrSMDRJ9aC1EhLw1Yy2IsTXyi8jn1hAhsdibs2my1lqT7DT0gO57vazlw/nhX9Zc24smmcdpPqPFghqN+bmNa2xmtqOktFpa1lxcmNpTPFZjmTW3a6ybbjDNd0RCLGcoWs75ca1hmnNjLSQ/NnSgpRutZZnWGjKy0mO6bR3L8/RmsHcda72azbucDZp2kTMzrM0Q3lproqX5apqxdW22cZmkXoRGMOZmLaR4FkssLhvbrFnDMp8hpaKxI7KQhfbTYlkztmyNpKXEYCJp1rJ8N58tspIZ9AXvl8n0MOZrl9BezXO0pkFDFoJBazOLorWG2nNuWfdZM3NtZjYuq3oq31m4bY29pZD2Fk17Fzs2sxm21jQi4ZWyzM+hkbM1cy4YMzaWM28vB7aQ/I0N2SEI3UfPLFhM1mXM+27LEtnXOTO0TBOyzNaYQaJBS+tgWkObzWZmtjV4nTr25vtiq6VWi0SaltlsX8am27J8JqkUy4istZyhMWP5WtdMc0biJTZG0tGs37VG+4QQeoDuWYcFE8s67juaXMNyhNlsNntItIbMcwua+5gWhwxN9PGdmblmhrGFqORs1QzbsNLetI5iGbOZrbnNjBuLPrSiHi1LgxDkx8EaxsxM8x2SaA1a0prYb5ofs25DhJ7QLR8vH8fMY5B3dphdcjwv2kXT8nKaswnCLJYKGePazBpaLMuovVYQs481edPiKZVr12XGplkbG62WrFvzkJ7SYtBSow8zhjHbyOpr1pJojRbRGrSf0Bq02oYI+q5z3ZoGzT0ISc7ZbGaGyLmYsG6PoaPpYxm1ptmkUj7nujYIItgY8ShkM7tIZM1bvR5zd6/NR9DmrllSpttWk8rrpZmRQloGa2vDtRkriQ037ZAQFnSsta/mD2ZGCH3dyyxGu0TOJDQ288ZtMblOx7oQhnyuEVqbsY9H2HDtspQo2AkvRVm2uc5iLeY9L213u5vRfM+6d3iKNlujPfVep41pKVp+3LptZjNbqTdsWyNLS01YvjN/eb/IDBGCvqCH0BOxTEeEkAhmM/PmbJ4Xk8VCWMvP82PMhpTCsrGxSKQ9s9lWlCLT3IwsXcte/tVbd//l7aMxsq7r/avdu3TbGC3Vq/esMaQmbbVpa8aYjew1MZtzhRaaoI/RfmrHX40QIugm3dEl97wNJmuQCCJyncOMvZgfG8uPi7UwjCFq6MpagxxomrZoaQk5F8NoJuXf1tjdjDuajW7/dfncP3et+IeVVC+vm/kxo4Ytw47PpqlZw1rQZLWs5ufmt+04FyJEiKD3XHPNGSFnpvWJEGGMMcMesPamaWR5nI41mu/FMsYyQkta5nNQehqstQqqme2YET3+XSOXXbbrzrb/2n/9dnL+V/6rHlUins+1ay2ttbZhLVItY2uN0PL7stgX+mHNXyEiRGR2i+665gwhj1k+IvJyzJjnYRmaTAvL22X5cccaDTOz7OMkY7hdqX8rzUwL8pJc927DqLy3J+/Gnbttd/fq/5M/u/+aF0Gk0na5W0usa0aL6lXZeSPKZ2vWEoKxkJ+X/SUh7TToFR0hyJmXYTkTeQ56YMzoMobJ3FtG1pFhWsecgzAzt9s05aXHGjarqf7tZXMZpOpf3bmzO1OjU7W3d227273b3r/++P3v19ekknXvtmnBbfOd+te/hd1dVhFpMGilWbaWrI9lMs4lIg2hxfVW+ugMQRB0yRlE5HUQ3eYeMwyTZVqTc3I2n0PMnCM2c2FFp7Jm8HBfvbDZOvbW67Ttn2xsVNSqrJ3utn/619/432oxlJ69u8P2dtistVL1erFttqKgNd8TLebnnGsajXONJK30GT3wGAQ5Q64h8nESmYecG2vONazlnokWZrFhjYU1s/m59ES+93wWYZjRHinyXBjMfGZpjcvmb/6vTggqNXPnMljzmR1e1ZhpK+S386ebz+X7rM6IrukGPZJ7EGIykcl8ZWttGQvLyNmOlpDPwWAhbMNY8z0MY4motCTaR/ZmOfdJ6Xm9vILZXLvWFm6E6J+/5799LKoe1rWZzVi0JKMirYWcy1rmx2F0tI9lLefiWB7r0pX8U78f0HGGJpZ7BqMPNOdgaMLEQgvJz7NmosZsNszPP5lQKzyF0j3eZljB7oc91fvszWzu7nZ325Cip7z//C37H1irepWMbe5sE4khIZKW9tFYC5rNhiQY8+tsjnkipU2+vk8+7kCy3FsThtGtY5rPwTRaRr6T9LHDfIZmJ/O5o2FkgqRIRbrTm20rK3fduyvy6v3f/fsS7rZ77+5shrd6efXsv/8O/4kV0tMbjW27w0oZ8mOU51zzy1izzYSOGaaFfI6DY6Yr+cYQRFqW5ZqhOdfRDo3GGmti+TGLiDDn7KccNvPzWIMRiRZ1UCI7IY1dm8nSv71/q3D5uNvQIi/5N7X//B3/zDKqFBnr2iklmbNZkkesNRbWYs1sqNZgEyy/PRzbSumBfV3kDCJpWdZyZr60yWDNX8wiZ7IsY61ZvsfWzVpjbQ3WEhESpXjLubaZ1rRB01RSa8ydbWaRhKKn7X/+Bv9RPGhoNLNrfLy1Mm0589Qwa1rLgjWThZaxxvIdzoIzUkoR3dLXvS+lci5v25fQ0GANE0JEC9OgwYLFGNbE2tqMQZLkbEWpPbTc1lwmXuqfRruNzbpNu2ZFlZW1p721f/Y3/Lf18sy4RtPMtXjlaWSM8fLEmGUtGFmwnA2jacdy7pZJSRL6gn9gRCqtxVrT5e2iEWthsYzBIhFpLKNBizWYXzYZmxk0qjzGSEniWcvYbOY9PbLtzu5mtnDFzL99mrWWt9g/f4P/98t7sbu7WYQxK68UDNtan+LOrJbll9E+WMv8euaxjaQkIz3+A3oipSsma2GNnoz5seV7MWtaokNY18+ttYzB+pLPjdtirfRyjuDtreTn2WbSq9jpXnd32N6N4al6aYzQ4m/5n/m3tI8rZTFI9ULWXHPz0axdWLTWmgQxJqa1Y1nOw0HSwoVUOasf8e0aHagkTaY1tLBMHjOy1heWsWi1qMGcy2drmhmtRT5nrDVRShqMSntEbLhm0zxvubo2d/faJosJVS9psGe13P0N/vsptl3XxMvZ8pJorNnWWsW7xpDvtThiGkzmx2UfHKskco0qqEtf8XmQtEzWMhqyTEcmrLVMTNa0LIugYWh9rDXmXAvTtJaFkmg5WxG81Zpzlwubbmt7F3bbZmtbFit5JUKat9D//B13BttmHiVPkkIGY5nFsg5rzqa1WFg+pznXZPk8liP5SBUFHf/UvGxak7kHo02G1hqNTFjTyI7m55a1Zs7btCzcLJRKqmFLhFB7i2bb3TDntbuR2Luz2WIItbeUh5Al9c/+hu51d2Fl1V55Xs9vB8u5zYbQMlnWGs3CGgxNC6bfJEkbLVQUhY5+UDretlzndbC0/DifTaaMNfNG0z6iaQYz1rQaM3j69hLbjKSIaMHdnbt8bvfuzp7SZoa7nIn2RFSyxzz133/Dv/f+c+/cSEnV69/Sx9b6yOede53VmsxvhzVN8zmttbDgIBsRXVGEkJ+ztYZ1iQlavgfNdw3NYEHzYzQYW2NZzjFSvfKq2Gw+cjStGtfudk2t7d67be0RZmbM3hKllRQK4t89//ljtXv/ubtvkZR679XLOdZttMS1f2ZT1Hyvj/lco8GcrbUwZB2R6JKIIoT+aU1rGpN7O7CwnJN1LJkvy5qGWD7XMJjQ1gb1Uk9JzGhPLTShsWv/tLFms7vboK2xLedaRN50pBalPfl//zF397puPKSnXu8lxnxvb1i7tkE5x2o0GdNag7UDrclniyDRLiWliJBrP6ijB805YrFYD39wSQxrB/lxsNBag/llY+IpqRUkCtHIj1uXu9xss5lrs9m6NEytZXm3V5JSenuD9Z/9mc1dt5luFZ1Pj2aY1nQzZjPIOaYJNcj8OGua74bQB1GUnYjIj+4ShNC8HU0WO/ZXMgiJmZEWhjZYJI219cN8RtVYVj09iZZliKytay7bGsOue3dtmr3x2ppp7V+pWur5VzzbNf/5Q/+jFjO0HpX37Flj0HTbjLX59WbwRDK0Zs3nYLGEECKRJBckIv/E5HXDWrvIsszzDBHmxxJjzpYfB1tLZW+MIesHRTJb7fVehXwuLFjTbe62htbsn2NctDwy23j0Ck/xr389s/Pe+0f8c1PWNjw6rSLG5PPa2nwuZDOztCci57DMms/JGUKSJJKdSOQf3ZHWnNNlmkZPPy7BPnIstx3ycxiLJD6ac7EOBRv2+pCMrPlcGmvGdffW3ubu7u7OGmp9YOjtyZu8enpttrvu//wZ/+wVt9kongranC2MzZaF1hq2YXkoX4sxzWIWCxEaSRKRSERy7R+D3JvFLpkWu4195Nch2hoL/SRbiFZrft00IoJZn3oQ06w1zbTWbI3RzXXdu1k3I5rMJFq1Jz0V2XDdf/6MBV03LA+hoS2ahsuaN1lrGDZpBUFmGRrzy1aIRisREiKS5Kv3Ne+X+2RNrjW/7Sfy2dCwX1gtP44+OnKzjkhLC82zQj67ZrZ853M2G24zm41phPw2PXgSsqT/3D/SGzZrzuazWVZj2bNlztc0ZmI5m5zL0NBk7ReMSFMSIlJE5Dn66PWOiHQs75dlkccd+ezr5/z1oTTGZNEENTmTFhJriGextmy7jFZUsNNorV2bzWB6+5exQdQzQV7yb/33f/7A+7/NxqxhrG2DNaTFGuylim1jeTqWYZqfW6OFtfYVaWoQIhEhevixw5j7jrO9sNBE2/HLoK8h9LEfNntJbS4mJcvZWrTweM6ZaUVkbK6NpZbH67jbiBp3u8xtSSnbbJLeleHF81691//8z//c/VTv32fubNoY43LdYY9GaA3pOWaupVJjwxg0gnxnjZW0ywqRFJGX/ZB5neuyfGm0/HJBWq2tNYnBwh1KNaxrCdKEvfuWRfMo2LGkmFjXtZWlUpjZZT3N2Nx1u/bWOXaH5dlzRfOq1+tf/4Z7/7HWW+zHtmYzG9dlWOTMZ9QrbDOHWmOMMS3WD2FahpSyyE4rkrMb+qI5Z+yYsSysy0Q7grDWYRFqDRYaZpZloRTc1ppYvlvLshZPMjaLgpwzjBLkg3VlT2PbuLFWgnFnheZtU9TTe/2r2ta17M3tH3db1zAuc7H5bEST1io+GBY1WFvTtCFWy2fWnKW0lOzTSMiZjnsfnXMOG8bydqFpQV6OTDwtNFg3ZtYgRZTlHIy1g9BmxFOMaZlIg16rtWPMfLY359625pwmR9vWxt7HxPak6vGk54qZua5rFxtuW/M9mta0xFsZQ/acbc61LD/OWuSz+WwpVapkn7HNP3jGxjZjrXVZri1oHc3nRKRjGWZjY1EiQhHMxroxEdvGVC+yMZ/ll733ks+77aJK1tawN2sllrG2TYv2xs3Cs8drT6m2ttmu3e5smDVbH/mcN2d7qbFt6EVcmxGEjplFhI0mVCpVyj5y4d6PGuacbWaWL2whLGfTsCi1aNiYjTHliXy+3jK2mTW0fG53qHoZtpbPfjp7vRfbvTOVJ22YRi2fTWYzbu2tZSzLitaT8tI1d9y72djHyKJWM820SKVtc5fqxXVtzkSttQ8hP05LpY2iDfkouuwr5uXM2DZzX0M3oTUNo/k5j5xrazM2lkT5ZS9tY4YhmG1DJ5otyGq/+37v2Zm8YphnObOc8zl3WXtjGZrkLTqfNWy7ZrtmxjBakjXWGqwT2y70FHY2gnhrzFgiayP8IkNmC7sx5McPY2Yzm2lNy/ucLWjOiURozg0zZqF81kHPsh/MiMacSaxhzqY/gX+fmRTysbRomkxbM5o1n8NaSSKVKjvZZmbGGLbW/Dg/FokxFuVg1toP34OWHxti/5WNkIuR9/2IwTBmts1m0Nyz0FrLfT4zQcvnhLEMc47Q+8CbFjbn5iwtrGGhD+wP+fe1GpYR2lsNw2hZY2vG2ghKopIqn1t3y4dtg1lbmzHfDRYh8r0jYgbzc5M1mpDP1soGbYwxxtiPMBjGzOzEWtZBsBa0nGuNfDeNmNY0n5stRvMqbtWeNWZms5eXx2yzfLaO+ePv/66xsVi1t2eYa0QsZtgGTUkqRKlis9sacc1mFuPODJYZFo1S0WxfpWEba2jJ5yyKWLbKYp1r5xhjzBj2icEwmJn9/5a1LFpDsJw7rOWzsSyWz6zFxmZzhrRSb8WYbaa91ws7fYas2fSH+L//ZWaQ9kZlW9sQmsVsDHuieISktxous461zeZzXdtmrGlYa2J9z+6MTs0244a9VdicrWKNTYKDXA3D2GzmRwYhQSqa1jTW0DEyzHcfayzndNAabDNMQ5I8HosxbpPeq20zs4SlMbf+FP8+M8jZc65twQQZM27L3mqV8Ibac445297G2EfXNhus0WDNtFcem+1LsTFbWyg/zlIQ5n7JxxGhiPSEIDNRyW+XEWthZM4FzfcwDRktw8xoS87SCkFraxQSu0YLGrNme/0p/vXbkLAYkzXZm2lr3be1SoSGtdby2VjTGvbGmM3aGhot27KoJRuLNOcsYwdpjGjJWK8GHetGohCZEbpDEJFCrGmNRkYs52iI5XusLfPrNQxNfowhImlZkHNj2BsZi7Gm/pSEFmRNBTHz2dJtzbpt4SlMZjNrlYzbtLcHa2sMrtaywuAyFiRiM1pLMyNni/w8TTt2/MAQovHmgtZ8LhZZ/mAsxtjatCPTWkOzaE2MzLSnErUDs35oZZhhmvw5lDX5js6N2RJZrdu6bmuPR7CZe7foeZrZ5qlk00wGa00Sm2s21h4vmW1jT2GYISLal2FJYZft6GGIkHUvCmq+1/Ld5JftKzSDma35q80vW+acc2+vPIUYM2POLMaY5vP9oVtZTfuKVOIaa8UbWrfb7b5VLMZ2t7le9VrbFTonNg3WWgu12HmbWat6uLZNSsvG8h21mDnXKgWDC2KYJLR6bchsx8JaWssvs9AaDTPGzG+XXzZNc44dKT0lb3Axlk0whvlevD9xV9RkNJoqYV2WqBW6zaaFsq1ttt1JPTVsqZRuo5u1mM8sh61rBk9q7saiNMxvixizBlUudszIuUOS2bUeurm11lq0DlksGGPMnPuY/Nwy5zCfTUqlkjAua85hjRnWYnj9hW0hZC1oITnnTKQlrHWb2ODizqxVKdZIZW8Na1qWYVlszQxzLlnGIL8dWlg+1xotkjOGg4wxksh7Q+hKa621/Ngiq4XBmBmGORdrshq0GdbVojyKUpEx1ppsWxtrjYY1qI41o8kOa28f5FwsFrz2JGKt+2Zrm9kYmqzIW2qoISMGy3SZNTRNdtiwB419tARrsK/WZKHI67mOIUnQiB5oyLpVay20hgbRRDRmxozFZLZMa0THjJk1rYqieMrb2nFmbC5baxltzXxGreWchuWzVtMs1lpaUT8FXeOazWxNGg9JseezsYfJaJjNrEU+m7nb6MTmIk9rMIbRtFq+U8Qws8MwkiTkvdk2rWVBa+S7j7XGxoYxMtasaUG+jMsg6ZEo5S02JmTmbotpms+xQ5G2FhxZCyLDaE3UipSQxmyuzdac7Q36UO1YsuYvzsfIx7Nm7lz7hTuWpGUwtkYWrZ9Uzr0yRJIE0SMtQsi65bNpzWdBfhwzNgvWWKMtyPdsDKaUElKFhrGcc43BGk3DRkLQnAtDiCyGidDeCq2ItWxbm62rxSJnKXS05TvTaGZmWN4yLZtdIyVjBsnnGmMZQYS5z/0FI5FEIug2DSGERiYsi5bP0Fprxhi247eTCZ6Z2Ri0SmmJkmfZMAxrhmGtaY5Y5PcNLRNazS8jay1yZtF1jq0Li5YJnogsrGmEZrTp+mwNZs0cIgxr0TStwTTync3jnPPhkEjk5aGRESa/DC0Wa75n1szaR2QQTbOx+U4q36nIYJiZVmZskIVlwToagtaazzR0BFnOYWFaNM1MN+ZhbzMSnrSariGUMSOTaazZupDP+bG11qY1TSZrTUfLi/sXiYho9FwhNMQQk4UWGg3ra5iZWaRl+Q7GNnYknrT2IQ8tM9esFZoNN2ot1hrtEBZpPpczJqhoDDNGk4WltTU0ZaxNq4QHc4wHWTNWPsfMxlrqmCEeM7YWmZxNQ8sPYcc5wh6EiLw5FDGEkYkmi4blx7XDGMuSrDVCY7ZpLTzSWkZqaQ1mY5GYbXKmEfPzBDnbkV82CsIMa8NCEyysiZwzCPEgM1taaTZn/sLMyBO3Y4mwjeXM2WQIcs51jNzH3EOERq9QyAhDTM5Mfl4W1hrGGJFz5GyMYa2plRYTssdyzmzoGMycsXw2y8TShFbzneXn/DwM0w7fDQ3y49YoIp/DFrJgH2gYbOOQbAYJZiw/5w9uezrn5diNCJl5tB2FGILJz/mLzecwjWVqWZizhc3PWZagyTSaGJZpIbYYmc/JYvk5yGdH0/qYPzjI2g8/5rsxjci5TIyGaVg+g4UtBsHesfgy2EcLrR+mHT54PWxDyMzDFRWUkc/JX+/Imp+HEVprmZ/nDA2zLCZRc84y8usG+RxjLYOsRssIUmi+lzVrH62PGBqNfbScMefkjGU5Y7YxyJml+WzI95pz+e382Fp+vea6fd1zyMwbCxXkHIJ99BHL2cJMc2atvfn9sKMsg6vbtIrMzK9bX7KytBmMoUWmQSzeCq1pDWvNbUjOJj+OZbQIQ2M5g252BDPbCPJzH6J9TPPZfvXjCMIa1myH7Wlv7A2ZeXc1nzlHH+v4Ma1BM2eT1rR+GOYM5RhmLKppLmsILVqGEMvYNIbo5mzQao+ysEZrZta0I0TWnGsL0SDmc8m5doRwuxsk66cz1MiwTGs0Gi3Gwp7vxbo+h+2W6y5vM/ONfTHk5+kXSMcvF+Svjh2UpsEcZ2RmLKycrfmMpmExQ4OGJtYiac/naM7hZvl9OoKFIOazaU3LDJZY25ic+W2IPeZzsmCZWKP5bPrAGvvJ7DjnPu1h5svzd9daP7RgHQvLGiNkxZrPHfM53zHKspZlWv7yGibz2YKkheVsrFnzxyMImiFa1jTT/Di6YRnJ0MjZaPK5kME0tFjLkPW1xvoz2PFhfuBbvluw1lrTmtYwamnke8y50dEQLMua5pd9tGAM0xoE0XK2Dppz2B8S0dDIdzSGYXbQsuT3C5of29ebTMwMyffCMmStadvmZmGXL8xPfCOyjLDWsrCG5bMlYj43G6G1aFjLgmkYERGM2fFjoyatQ9NBM39v0fy+j3PMjnMN5SNMs4ZWE3O2LIKZn/tYfr3WWOY+b/uKX1logubH5XN+GS1nrA2XNUKY/LjWMiaftfy8saY1LcjSOj5b/pdZfmw/tI4ZDDONUMsv1/LdfDdNWhpmI0HDyDrWGizvenj5+0GrkfW1rCP20xlhrTEz5sxnEyZrfpwITR+bcw1Zy9nSxPK/7KJp7ZDPxRjW2mKJlmX5baORkQWtZUxrLd+LZY3WaGzbjrctj/W7IbLku2kZGR2LBS3nmGF+udY0vPmLTcvPc84vWws587/KIqNjtKbBmnNZy7l8Nn01sZyN1vzVtUwj8+vFgtmwo+Ps5jdE5AxN/mqYhhYMa/abOZdFa7Gmo4UhQ8NYX61lIf/rLcQOrGUZrR1ozdBkoiXfk7M1msaaFjLzc/tYLMvnzMxjN2J+yy06CFkfSwfWfOZz1qwxrGWNZUEjLE0jmHMZliXWsvyvvhrtYy1naDKttdZMQ5YcjTXyGdNYQzLnWCzN/Nxk2ZjX3X7jLVo+I8vnIp/7+OVMM41u1mBZNK0JshjWh/lekGX538Tyvfy+5rM15zQtLS3LiOn4XmsIGgYLk3Mfn/mz/eYELWSxfEcjw/Q1WAbz43yupmlNowVrtC/rI+fyv60df7AvLXNOay0ho0HrmKb5ZbAGy/dov/jjfcX5JYR8Np8dZ8yZfaw1RhY7lp/XaGi0pmmYMLF8Rmv/m/LH+/ps0PzciIXWNA3L+oGmNTIay/wvsS/oV+zyOLknkTNdxzZLc2axvB/mLMKgVKoQXcbMfgeisSwWtBbMMrHm2nIu0w7LGpnQtH+EPvu5wzK6yfMTm2XENGfO9urxAdH5929Xlx0zv8toTCYLrR00jObacp97a5gzf8q7NZgI8rr8TZgRJusyQbsM9qoHuns5M7/ZnIvlbGFZc06mCc19mda8be0f1Y+6D2tZ5NqedDrnnrV25PU6znm7dJe6DfNbHiyvm7eT5XFZy4J3P2Grfs08zjU67kPygOZsrePD9mTHzDVnyWXMb3tNu60DTbtoHhfTMr/Gys9ddoymRZD1IDyE1qD10MjQbZfNJw7M770ZdmQ6aK6NDGvy579mYZpEvrhLax1r3TSE3c6Zo0MX5Jz9xs45By2axyaDtaw/P8OESUIP7TImkuewbpprt5nNYxAjf4iDybRo2o2WNdby579c5x65576b5NoxeRvz6UO0PCaz39xgmmVZNP8uzex2bYduL2fOtDByXQ/oYRixILxA8nuf+3zhtI7274GY5vXyxXNPE6zLF8/LHvTmT3LtaLfJstayP7kuc7ZX9lVvl4XG+kFVrqGjY38Q5nmIZflT78UuP+u8bLdezXU+zGPkz3Ltcp0ma39e+aXu1mi0V+d8ZZg/0rWn5Y89X7+f4pzn5uzN58sf7Vq7/Mmvr5qfejT3DGEfzZ/vmmv7c7M+2/HzT4ZGzBePjv2pGJo//PVufp1DRpPHoad5uT+Vc/7415v5xY4s6+HjPf0H93rxK16WxT4Y8x/mQ5f26zmXeT//Ab8jv+LFcu4J+w+3635JFruca5f/VJ5/+f9f/v+X///l//85FgA=';
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(255,207,128,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function cloud(x,y,w,h,rotation,alpha){
  if(!smoke.complete||!smoke.naturalWidth)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;ctx.drawImage(smoke,-w/2,-h/2,w,h);ctx.restore();
}
// Only the overlay moves. Use an authored curve map for each painting.
let faceMotion=null;
const WIND = [[[146,214],[170,245],[222,240],[252,226],[293,248],[323,271]],[[125,363],[148,350],[160,319],[182,309],[201,315]],[[235,273],[260,285],[267,321],[308,335],[333,334]],[[310,368],[328,373],[346,389],[365,399]],[[482,402],[486,370],[503,345],[521,309],[520,293]],[[762,183],[785,193],[810,202]],[[330,705],[269,709],[198,731],[151,788],[134,853],[150,890],[209,910],[248,924],[258,976],[272,1009],[341,1021]],[[438,752],[472,727],[498,764],[534,787],[585,786]],[[598,719],[623,743],[652,770],[686,765],[720,745],[748,714]],[[305,871],[328,844],[367,827],[402,833],[429,849],[466,831],[477,821]],[[486,990],[510,1007],[527,1036]],[[654,632],[676,619],[690,644],[684,661]],[[718,589],[727,616],[749,629],[776,625]],[[758,580],[820,576],[877,597],[881,644],[903,662],[908,696]],[[842,688],[842,729],[865,752],[879,778],[868,814],[854,834]],[[137,1227],[157,1181],[196,1140],[237,1140],[281,1160],[331,1179],[367,1165],[394,1132],[444,1134],[482,1157],[522,1164],[567,1138],[598,1107]],[[550,1207],[608,1204],[659,1186],[699,1166],[703,1141],[673,1121],[701,1091],[727,1060],[719,1035],[688,996],[667,978]],[[749,1180],[773,1172],[805,1187],[835,1198],[862,1174],[871,1130],[884,1087],[882,1063],[850,1046],[843,1027],[869,1007],[893,1003]],[[772,1071],[807,1068]],[[816,1004],[840,976]],[[894,909],[915,920]]];
let PEA=faceMotion?.light ?? [263.4,271.1];
const TAU=2*Math.PI;
function mapPoint(p){return faceMotion ? [13+p[0]/800*494,13+p[1]/1200*754] : [(p[0]-43)/926*W,(p[1]-59)/1390*H];}
function makeTrail(raw,i){
 const p=raw.map(mapPoint), samples=[p[0]], dist=[0];
 for(let j=0;j<p.length-1;j++){
  const a=p[Math.max(0,j-1)],b=p[j],c=p[j+1],d=p[Math.min(p.length-1,j+2)];
  const steps=Math.max(5,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2.2));
  for(let k=1;k<=steps;k++){
   const u=k/steps,u2=u*u,u3=u2*u;
   const n=b.map((v,h)=>.5*((2*v)+(-a[h]+c[h])*u+(2*a[h]-5*v+4*c[h]-d[h])*u2+(-a[h]+3*v-3*c[h]+d[h])*u3));
   const old=samples.at(-1);samples.push(n);dist.push(dist.at(-1)+Math.hypot(n[0]-old[0],n[1]-old[1]));
  }
 }
 return {samples,dist,length:dist.at(-1),big:raw.length>=7,speed:31+(i%5)*4,phase:(i*.381966)%1};
}
let trails=(faceMotion?.curves ?? WIND).map(makeTrail);
function flow(t){
 for(let i=0;i<trails.length;i++){
  const {samples,dist,length,big,speed,phase}=trails[i];
  const tail=Math.min(length*.66,big?68:46);
  const cycle=length+tail+speed*(.76+(i%3)*.2);
  const head=(t*speed+cycle*phase)%cycle;
  if(head-tail>length)continue;
  for(let j=1;j<samples.length;j++){
   const delta=head-dist[j];if(delta<0||delta>tail)continue;
   const u=delta/tail,k=Math.sin(Math.PI*u)**1.38;
   const edge=Math.min(1,dist[j]/7,(length-dist[j])/8)*k;
   if(edge<.015)continue;
   const f=(s,p)=>[p[0]+.75*Math.sin(s*.09-t*2.55+i),p[1]+(big?2.8:1.5)*Math.sin(s*.071-t*2.52+i*.81)];
   const a=f(dist[j-1],samples[j-1]),b=f(dist[j],samples[j]);
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
   ctx.lineCap='round';
   ctx.lineWidth=big?6:4;
   ctx.strokeStyle='rgba(232,205,158,'+(edge*(faceMotion ? .10 : .17))+')';ctx.stroke();
   ctx.lineWidth=big?2.1:1.35;
   ctx.strokeStyle='rgba(255,226,165,'+(edge*(faceMotion ? .38 : .66))+')';ctx.stroke();
  }
 }
}
// Pearl: transmitted light through a small sphere, not a star-shaped sprite.
function pearl(t){
 const [x,y]=PEA;
 const angle=TAU*(t+.36)/4.6;
 const breath=Math.pow(.5-.5*Math.cos(angle),1.08);
 const sweep=-2.28+.82*Math.sin(angle-.28);
 const radius=8.6;
 glow(x+.8,y+.6,49,'rgba(217,139,48,'+(.085+.23*breath)+')');
 glow(x-.8,y-1.1,26,'rgba(235,170,67,'+(.085+.31*breath)+')');
 glow(x-1.1,y-1.7,10.7,'rgba(255,225,157,'+(.09+.39*breath)+')');
 ctx.save();
 ctx.lineCap='round';
 // Tapered crescent: a moving reflection confined to the bead's rim.
 for(let i=0;i<24;i++){
   const u=(i+.5)/24, a=sweep+(u-.5)*1.7;
   const soft=Math.sin(Math.PI*u)**1.8;
   ctx.beginPath();ctx.ellipse(x-.35,y+.15,radius,radius*.91,-.2,a-.043,a+.043);
   ctx.lineWidth=1.25+.85*soft;
   ctx.strokeStyle='rgba(255,231,173,'+(soft*(.16+.6*breath))+')';ctx.stroke();
 }
 ctx.restore();
 // Faint motes remain round; no cross flares around the pearl.
 for(let i=0;i<13;i++){
   const life=(t*(.14+(i%4)*.015)+i*.6180339)%1;
   const a=i*2.39996+t*.18,r=15+life*(24+(i%5)*6);
   const q=x+Math.cos(a)*r,w=y+Math.sin(a)*r*.80;
   const b=Math.sin(Math.PI*life)**2*(.14+.28*breath);
   ctx.beginPath();ctx.arc(q,w,.62+(i%4)*.22,0,TAU);ctx.fillStyle='rgba(255,210,123,'+b+')';ctx.fill();
 }
}

// Lantern: a confined warm core and amber spill, without crossed flares.
function lantern(t){
 const [x,y]=PEA;
 const phase=TAU*(t+.20)/5.6;
 const lift=.5-.5*Math.cos(phase);
 const flutter=.45*Math.sin(2*phase-.4)+.32*Math.sin(3*phase+1.3)+.16*Math.sin(5*phase);
 const power=.28+.62*lift+.08*flutter;
 glow(x-1,y+2,55,'rgba(213,127,41,'+(.06+.30*power)+')');
 glow(x+1,y+1,29,'rgba(242,165,59,'+(.07+.43*power)+')');
 // The core sways a little inside the lantern opening; the lantern never shifts.
 ctx.save();ctx.beginPath();ctx.ellipse(x,y,8.4,13.8,0,0,TAU);ctx.clip();
 ctx.translate(x+1.25*Math.sin(phase*2),y-.8*Math.cos(phase*3));
 ctx.scale(.77,1.35);glow(0,0,10.7,'rgba(255,228,164,'+(.14+.65*power)+')');
 ctx.restore();
}
function valley(t){
 // Wind profiles are in canvas coordinates and avoid the central figure.
 for(const [x,y,w,h,dx,dy,angle,opacity,period,offset] of faceMotion.mist){
  const p=TAU*t/period+offset;
  const tide=.5+.5*Math.sin(p-.5);
  cloud(x+dx*Math.sin(p),y+dy*Math.cos(p),w,h,angle+.075*Math.sin(p),opacity*(.57+.43*tide));
 }
}

const majorScenes={
 fool:{kind:'dawn',light:[90,198],curves:[],mist:[[75,367,150,90,28,10,-.1,.35,8.6,.3],[76,625,134,80,23,7,-.2,.28,9.7,1.7]]},
 magician:{kind:'altar',light:[250,460],curves:[],mist:[],points:[[121,448],[208,525],[303,509],[364,522],[165,69]]},
 priestess:{kind:'veil',light:[359,104],curves:[],mist:[[361,111,148,73,28,9,-.22,.27,8.6,.8]],book:[288,362]},
 empress:{kind:'wheat',light:[430,122],curves:[],mist:[],points:[[98,539],[123,505],[151,482],[172,463]]}
};
function majorLight(t,p){
 const [x,y]=p.light;
 const oscill=(duration,shift=0)=>.5-.5*Math.cos(TAU*(t+shift)/duration);
 if(p.kind==='dawn'){
  const a=oscill(6.8,.65);
  glow(x,y,72,'rgba(226,153,63,'+(.085+.24*a)+')');
  glow(x,y+6,31,'rgba(255,206,124,'+(.07+.22*a)+')');
 }else if(p.kind==='altar'){
  p.points.forEach(([gx,gy],i)=>{
   const phase=((t+.35)%5.8)/5.8;const center=.12+i*.17;
   const pulse=Math.exp(-((phase-center)**2)/.006);
   glow(gx,gy,i===4?20:15,'rgba(248,191,92,'+(.025+.62*pulse)+')');
   glow(gx,gy,i===4?6:4,'rgba(255,220,146,'+(.025+.38*pulse)+')');
  });
 }else if(p.kind==='veil'){
  const a=oscill(7.7,.8);
  glow(x+2*Math.sin(t*.72),y,52,'rgba(207,188,155,'+(.055+.26*a)+')');
  const [bx,by]=p.book;const b=oscill(6.7,2.2);
  glow(bx,by,13,'rgba(231,191,119,'+(.045+.27*(b**4))+')');
 }else if(p.kind==='wheat'){
  const a=oscill(6.6,1.2);
  glow(x,y,80,'rgba(210,132,43,'+(.065+.19*a)+')');
  p.points.forEach(([gx,gy],i)=>{
   let b=oscill(4.7,-i*.54);
   glow(gx,gy,37,'rgba(247,175,65,'+(.025+.29*(b**3))+')');
  });
 }
}

// Anchor coordinates are resolved against each final 800×1200 artwork for the 520×780 canvas.
const batchTwoFx={
 emperor:{kind:'throne',light:[260,410],points:[[79,379],[445,378],[260,609]]},
 hierophant:{kind:'incense',light:[53,344],window:[435,209]},
 chariot:{kind:'dust',light:[418,518]},
 strength:{kind:'touch',light:[190,263]},
 wands:{kind:'wood',light:[312,177],path:[[165,662],[204,502],[259,344],[282,256],[312,189],[360,119]]},
 cups:{kind:'water',light:[260,548],mouth:[260,209],radius:[84,17]},
 swords:{kind:'blade',light:[263,182],path:[[268,432],[268,222],[263,129]]},
 coins:{kind:'engraving',light:[257,319],radius:[128,131]}
};
for(const [id,fx] of Object.entries(batchTwoFx))majorScenes[id]={...fx,batch:2,curves:[],mist:[]};
function strand(path,t,period,alpha,color,wide,span=.18){
 const head=(t%period)/period;
 // Follow piecewise-linear traced coordinates without ever moving the underlying art.
 const total=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
 const len=total.reduce((a,b)=>a+b,0);
 let at=0;
 for(let i=0;i<total.length;i++){
  const [x,y]=path[i], [a,b]=path[i+1], n=Math.max(2,Math.round(total[i]/2));
  for(let j=0;j<n;j++){
   const u=j/n,v=(j+1)/n, d=head-(at+u*total[i])/len;
   if(d<0||d>span)continue;
   const f=Math.sin(Math.PI*d/span)**1.7;
   ctx.beginPath();ctx.moveTo(x+(a-x)*u,y+(b-y)*u);ctx.lineTo(x+(a-x)*v,y+(b-y)*v);
   ctx.lineCap='round';ctx.strokeStyle='rgba('+color+','+(alpha*f)+')';ctx.lineWidth=wide;ctx.stroke();
  }
  at+=total[i];
 }
}
function batchLight(t,p){
 const [x,y]=p.light,q=(period,shift=0)=>.5-.5*Math.cos(TAU*(t+shift)/period);
 if(p.kind==='throne'){
   for(const [i,[a,b]] of p.points.entries()){
    const v=q(6.3,-i*.78)**2;
    ctx.save();ctx.translate(a,b);ctx.scale(1.12,.43);glow(0,0,66,'rgba(219,151,72,'+(.04+.31*v)+')');ctx.restore();
   }
 }else if(p.kind==='incense'){
   const [wx,wy]=p.window;glow(wx,wy,77,'rgba(234,181,96,'+(.04+.18*q(8.2))+')');
   for(let i=0;i<3;i++){const u=(t*(.20+i*.01)+i/3)%1;cloud(x+12*Math.sin(u*4+i),y-35-128*u,51+49*u,37+19*u,-.60,.39*Math.sin(Math.PI*u));}
   glow(x,y,26,'rgba(225,144,59,'+(.07+.15*q(5.4))+')');
 }else if(p.kind==='dust'){
   for(let i=0;i<3;i++){
    const u=(t*.28+i/3)%1;
    cloud(x+94*u,y+17*Math.sin(u*3)+i*13,116+u*35,39+u*12,-.22,.37*Math.sin(Math.PI*u));
   }
   glow(x+40,y-52,32,'rgba(224,160,85,'+(.02+.2*q(4.8)**2)+')');
 }else if(p.kind==='touch'){
   const v=q(5.9,.6);
   glow(x,y,57,'rgba(231,154,68,'+(.045+.23*v)+')');
   glow(x-3,y-1,23,'rgba(255,211,138,'+(.06+.32*v)+')');
 }else if(p.kind==='wood'){
   strand(p.path,t,4.8,.72,'244,169,81',3.1,.31);
   const v=q(4.8,-1.6);
   glow(x,y,31,'rgba(233,155,68,'+(.05+.32*(v**2))+')');
 }else if(p.kind==='water'){
   for(let i=0;i<4;i++){
    const u=(t*.62+i/4)%1,[rx,ry]=p.radius;
    ctx.beginPath();ctx.ellipse(x,y,3+u*rx,1+u*ry,0,0,TAU);
    ctx.lineWidth=1+.9*(1-u);ctx.strokeStyle='rgba(244,211,159,'+(.48*Math.sin(Math.PI*u)*(1-u*.48))+')';ctx.stroke();
   }
   const [cx,cy]=p.mouth;glow(cx,cy,45,'rgba(239,176,91,'+(.045+.21*q(5.1))+')');
 }else if(p.kind==='blade'){
   strand(p.path,t,5.4,.82,'226,228,208',2.2,.24);
   glow(x,y,42,'rgba(172,194,190,'+(.035+.20*q(5.4,.4))+')');
 }else if(p.kind==='engraving'){
   const [rx,ry]=p.radius, u=(t/5.5)%1, ox=x+(u*2-1)*rx*1.7;
   ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.clip();
   const g=ctx.createLinearGradient(ox-55,y-40,ox+55,y+40);
   g.addColorStop(0,'rgba(255,206,118,0)');g.addColorStop(.4,'rgba(239,170,69,.09)');
   g.addColorStop(.53,'rgba(255,214,136,.34)');g.addColorStop(.68,'rgba(242,190,89,.11)');g.addColorStop(1,'rgba(255,206,118,0)');
   ctx.fillStyle=g;ctx.fillRect(x-rx,y-ry,rx*2,ry*2);ctx.restore();
 }
}

const batchTwo={
 emperor:{name:'皇帝',number:'IV',en:'THE EMPEROR',
  upright:['把界線立清楚','這次先決定誰負責、做到哪裡，再把規則講清楚。'],
  reversed:['不是每件事都要管','把標準說明白，留一點空間讓別人用自己的方式做好。']},
 hierophant:{name:'教皇',number:'V',en:'THE HIEROPHANT',
  upright:['先理解這套做法','找一個做過的人問問規矩從哪裡來，再決定要沿用哪一部分。'],
  reversed:['不必照單全收','分清楚哪些規矩保護了大家，哪些只是習慣。先挑一條來檢驗。']},
 chariot:{name:'戰車',number:'VII',en:'THE CHARIOT',
  upright:['先定方向，再加速','挑一個目標，讓手邊兩股力朝同個方向走。'],
  reversed:['別讓速度替你做決定','如果兩件事在拉扯，先停一下，定哪一件必須優先。']},
 strength:{name:'力量',number:'VIII',en:'STRENGTH',
  upright:['穩住比壓住有用','先讓情緒有地方落下，再用清楚的語氣說自己需要什麼。'],
  reversed:['不用硬撐才算有力','把正在消耗你的事說出來，找一件能暫停或分工的。']},
 wands:{name:'權杖王牌',number:'權杖 · A',en:'ACE OF WANDS',
  upright:['有火花就先試','挑一件讓你想動手的事，今天做個最小版本。'],
  reversed:['先替靈感留位置','如果點子一直斷線，先少接一件事，留一段完整時間。']},
 cups:{name:'聖杯王牌',number:'聖杯 · A',en:'ACE OF CUPS',
  upright:['讓感受有個出口','把那句關心說出來，或留十分鐘寫下自己的感覺。'],
  reversed:['先把自己的杯子補滿','在答應別人之前，先問自己還剩多少心力。']},
 swords:{name:'寶劍王牌',number:'寶劍 · A',en:'ACE OF SWORDS',
  upright:['把問題說明白','用一句話寫下真正卡住的是什麼，再列出能查證的事。'],
  reversed:['先別急著下結論','把事實、推測和情緒分開，再決定要不要開口。']},
 coins:{name:'錢幣王牌',number:'錢幣 · A',en:'ACE OF PENTACLES',
  upright:['把機會變成第一步','今天先保留一點預算或時間，做一個能交付的小成果。'],
  reversed:['先算清楚你要投入什麼','機會看起來不錯，也先把時間、成本與風險列出來。']}
};

const batchThreeFx={
 wheel:{kind:'ring',light:[260,294],radius:[180,180]},
 justice:{kind:'scales',light:[175,302],points:[[93,364],[204,363]]},
 hanged:{kind:'grove',light:[271,500]},
 death:{kind:'renewal',light:[455,174],sprout:[406,588]},
 temperance:{kind:'pour',light:[256,360],path:[[231,178],[280,216],[314,275],[341,355]]},
 devil:{kind:'embers',light:[257,578],points:[[149,531],[196,544],[297,539],[357,529]]}
};
for(const [id,fx] of Object.entries(batchThreeFx))majorScenes[id]={...fx,batch:3,curves:[],mist:[]};
function batchThreeLight(t,p){
 const [x,y]=p.light,q=(period,shift=0)=>.5-.5*Math.cos(TAU*(t+shift)/period);
 if(p.kind==='ring'){
  const [rx,ry]=p.radius,phase=TAU*t/8.8;
  for(let i=0;i<30;i++){
   const u=(i+.5)/30,a=phase-.46+u*.92,f=Math.sin(Math.PI*u)**2;
   ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,a-.021,a+.021);
   ctx.strokeStyle='rgba(245,193,111,'+(.62*f)+')';ctx.lineWidth=1.1+3*f;ctx.lineCap='round';ctx.stroke();
  }
  glow(x+rx*Math.cos(phase),y+ry*Math.sin(phase),20,'rgba(223,150,56,.24)');
 }else if(p.kind==='scales'){
  for(let i=0;i<2;i++){
   const [a,b]=p.points[i],v=q(5.8,i*2.9)**2;
   ctx.save();ctx.translate(a,b);ctx.scale(1.18,.40);glow(0,0,43,'rgba(255,212,137,'+(.04+.58*v)+')');ctx.restore();
  }
 }else if(p.kind==='grove'){
  const pulse=q(7.8,1.1);
  for(let i=0;i<3;i++){
   const offset=21*Math.sin(t*.54+i*.73);
   ctx.save();ctx.translate(x-24+i*23+offset,y-38+i*18);ctx.rotate(.42);
   ctx.scale(.61,1.57);glow(0,0,47,'rgba(231,199,145,'+(.025+.19*pulse)+')');ctx.restore();
  }
 }else if(p.kind==='renewal'){
  const v=q(7.4,.7),[a,b]=p.sprout;
  glow(x,y,83,'rgba(232,158,71,'+(.04+.24*v)+')');
  glow(a,b,27,'rgba(214,183,108,'+(.025+.39*(v**2))+')');
 }else if(p.kind==='pour'){
  for(let i=0;i<3;i++)strand(p.path,t+i*.43,1.29,.58,'221,225,199',1.65,.32);
  const [bx,by]=p.path.at(-1);
  for(let i=0;i<2;i++){let u=(t*.83+i*.5)%1;ctx.beginPath();ctx.ellipse(bx,by,1+22*u,1+6*u,0,0,TAU);ctx.strokeStyle='rgba(241,199,130,'+(.32*Math.sin(Math.PI*u))+')';ctx.lineWidth=1.15;ctx.stroke();}
  glow(bx,by,20,'rgba(228,176,98,'+(.05+.18*q(5.8))+')');
 }else if(p.kind==='embers'){
  p.points.forEach(([a,b],i)=>{
   const v=q(6+ i*.31,.69*i);
   glow(a,b,27,'rgba(228,126,54,'+(.025+.30*(v**3))+')');
   let u=(t*.19+i*.27)%1;
   ctx.beginPath();ctx.arc(a+9*Math.sin(u*4+i),b-34*u,1.1+i*.15,0,TAU);
   ctx.fillStyle='rgba(245,162,91,'+(.48*Math.sin(Math.PI*u))+')';ctx.fill();
  });
 }
}

const batchThree={
 wheel:{name:'命運之輪',number:'X',en:'WHEEL OF FORTUNE',
  upright:['順著已經發生的變化','分清哪些事已經變了、哪些還在你手上。先對下一件可做的事動手。'],
  reversed:['先別急著把局面轉回去','如果同樣的卡點一直重來，找出最早發生的那一步，先改那裡。']},
 justice:{name:'正義',number:'XI',en:'JUSTICE',
  upright:['用同一個標準衡量','把兩邊的理由攤開看。做決定前，先說清楚你採用的是哪個標準。'],
  reversed:['先查清不對等的地方','別只看結果，回頭核對兩邊拿到的資訊、時間和選擇是否相同。']},
 hanged:{name:'吊人',number:'XII',en:'THE HANGED MAN',
  upright:['先停一下，換個角度看','暫時不解決它。改從另一個人的位置描述一次，看會不會發現新線索。'],
  reversed:['別讓等待變成原地踏步','給自己一個可回頭的期限，期限到就用當下知道的事做一個小決定。']},
 death:{name:'死神',number:'XIII',en:'DEATH',
  upright:['讓一件做完的事收尾','選一件已不再適合的做法，清楚告一段落，把空出來的位置留給新的選擇。'],
  reversed:['不用一次把舊的全部放下','先停掉一項已不再幫忙的習慣，看看哪一部分值得留下。']},
 temperance:{name:'節制',number:'XIV',en:'TEMPERANCE',
  upright:['慢慢調出適合你的比例','不用二選一。先把兩個做法各取一小部分，試一輪再調。'],
  reversed:['先找出哪一邊加太多','把最吃時間或心力那部分減一點，給其他重要的事留位置。']},
 devil:{name:'惡魔',number:'XV',en:'THE DEVIL',
  upright:['看清讓你一直重來的東西','問自己：我是真的想要，還是只是習慣？先為那個習慣設一個小限制。'],
  reversed:['從一個能鬆開的地方開始','不必立刻全改。今天先停一次自動反應，換成一個你自己選的動作。']}
};

const batchFourFx={
 tower:{kind:'distant-light',light:[210,228],seam:[164,192]},
 star:{kind:'starlight',light:[201,97],ripple:[98,556],minor:[]},
 moon:{kind:'moon-mist',light:[259,120],reflection:[260,600]},
 sun:{kind:'sun-warmth',light:[327,106],reflection:[334,613]},
 judgement:{kind:'valley-call',light:[455,87],mistCentres:[[176,369],[256,421],[385,456]]},
 world:{kind:'wreath',light:[260,303],radius:[212,265]}
};
for(const [id,fx] of Object.entries(batchFourFx))majorScenes[id]={...fx,batch:4,curves:[],mist:[]};
function batchFourLight(t,p){
 const [x,y]=p.light,q=(period,shift=0)=>.5-.5*Math.cos(TAU*(t+shift)/period);
 if(p.kind==='distant-light'){
  const v=q(6.6,.4)**3,[a,b]=p.seam;
  glow(x,y,91,'rgba(220,195,157,'+(.025+.28*v)+')');
  glow(a,b,37,'rgba(231,157,80,'+(.03+.23*q(6.6,-.5)**2)+')');
 }else if(p.kind==='starlight'){
  glow(x,y,34,'rgba(246,219,167,'+(.07+.36*q(6.9,.2))+')');
  for(const [i,[sx,sy]] of p.minor.entries())glow(sx,sy,10,'rgba(231,219,186,'+(.03+.28*q(6.9,-.9*i)**3)+')');
  const [a,b]=p.ripple;
  for(let i=0;i<3;i++){
   const u=(t*.38+i/3)%1;
   ctx.beginPath();ctx.ellipse(a,b,1+41*u,1+11*u,0,.12,TAU-.12);ctx.strokeStyle='rgba(213,208,166,'+(.36*Math.sin(Math.PI*u)*(1-u))+')';ctx.lineWidth=1.45;ctx.stroke();
  }
 }else if(p.kind==='moon-mist'){
  const p0=TAU*t/9.2;
  cloud(x-18+46*Math.sin(p0),y+12+7*Math.cos(p0),171,37,-.18,.39);
  const [a,b]=p.reflection;
  ctx.save();ctx.translate(a,b+21*Math.sin(p0+.5));ctx.scale(.46,1.71);glow(0,0,54,'rgba(206,190,149,'+(.07+.24*q(9.2,.33))+')');ctx.restore();
 }else if(p.kind==='sun-warmth'){
  const v=q(7.3,.38),[a,b]=p.reflection;
  glow(x,y,98,'rgba(242,170,70,'+(.05+.23*v)+')');
  glow(x,y,49,'rgba(255,207,126,'+(.04+.17*v)+')');
  ctx.save();ctx.translate(a,b);ctx.scale(1.3,.38);glow(0,0,74,'rgba(243,177,82,'+(.03+.24*v)+')');ctx.restore();
 }else if(p.kind==='valley-call'){
  const u=q(7.9,.4);
  for(const [i,[a,b]] of p.mistCentres.entries()){
   cloud(a+(i-1)*37*u,b+10*Math.sin(TAU*t/7.9+i),149+i*10,65,.1*(i-1),.32*(.6+.4*u));
  }
  glow(x,y,39,'rgba(236,178,94,'+(.06+.23*q(7.9,.92))+')');
 }else if(p.kind==='wreath'){
  const [rx,ry]=p.radius,phase=TAU*t/8.2-Math.PI/2;
  for(let i=0;i<17;i++){
   const u=i/16,a=phase-u*.91;
   const s=Math.max(0,Math.sin(Math.PI*u))**1.65;
   const a0=x+rx*Math.cos(a),b0=y+ry*Math.sin(a);
   glow(a0,b0,7+5*s,'rgba(227,171,76,'+(.46*s)+')');
  }
  glow(x+rx*Math.cos(phase-.21),y+ry*Math.sin(phase-.21),21,'rgba(225,156,64,.18)');
 }
}

const batchFour={
 tower:{name:'高塔',number:'XVI',en:'THE TOWER',
  upright:['先顧住還站得穩的部分','有些事突然變了。先保住必要的安排，其他決定等情況看清楚再做。'],
  reversed:['別等到撐不住才修','從早就鬆動的地方選一處處理，不用等小問題變成大問題。']},
 star:{name:'星星',number:'XVII',en:'THE STAR',
  upright:['留一點時間慢慢恢復','照顧一件能讓你回到平常的事。現在不用趕著證明什麼。'],
  reversed:['把遠目標縮成今天做得到的事','選一件做完會讓你踏實的小事，先不要拿它去跟別人的進度比。']},
 moon:{name:'月亮',number:'XVIII',en:'THE MOON',
  upright:['不確定就先多看一步','記下你看到的證據和仍在猜的地方。重要的決定等多確認一件事再做。'],
  reversed:['有一件事已經清楚些了','把剛得到的線索和舊猜測分開，別讓先前的焦慮替你解讀。']},
 sun:{name:'太陽',number:'XIX',en:'THE SUN',
  upright:['把好消息說出來','今天可以大方承認一件做得好的事，也讓一起幫忙的人知道。'],
  reversed:['好事不必做到滿分才算','先承認已經順利的部分，再挑一件真有必要的事改善。']},
 judgement:{name:'審判',number:'XX',en:'JUDGEMENT',
  upright:['回頭看過，再往前答覆','把同一件事的舊做法和這次的新選擇放在一起。選你現在願意承擔的那個。'],
  reversed:['不用一直重審過去的你','留下這次學到的一件事，定一個小改變，別再用同一個錯反覆責備自己。']},
 world:{name:'世界',number:'XXI',en:'THE WORLD',
  upright:['把這一段好好收完','確認完成了什麼、還要交接什麼。留個紀錄，再放心往下一段走。'],
  reversed:['補上最後那個缺口','先只挑一件會阻擋結案的事。做完就收尾，不必把範圍再擴大。']}
};

// Anchors use 360×540 art inspection coordinates, mapped onto the inset artwork.
const b5px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchFiveFx={
 // ART_ANCHORS
 w02:{points:[[138,155],[270,145]]},
 p02:{points:[[77,170],[283,143]],ribbon:[[[180,153],[106,122],[68,80],[33,125]],[[33,125],[0,176],[24,228],[81,216]],[[81,216],[125,213],[153,168],[180,153]],[[180,153],[231,110],[242,74],[286,80]],[[286,80],[349,81],[372,178],[300,192]],[[300,192],[263,208],[218,178],[180,153]]]},
 c02:{points:[[150,450],[212,451]]},
 w03:{points:[[64,232],[105,196],[133,179],[156,165]]},
 s02:{points:[[125,151],[224,270],[240,152],[138,267],[184,246]]},
 s03:{points:[[179,285]]},
 c03:{points:[[86,148],[156,88],[270,163]]},
 p03:{points:[[180,110],[123,143],[238,143]]},
};
for(const [id,fx] of Object.entries(batchFiveFx))majorScenes[id]={kind:id,batch:5,light:b5px(fx.points[0]),curves:[],mist:[],...fx};
function batchFiveLight(t,p){
 const points=p.points.map(b5px);
 const [x,y]=points[0];
 const rise=(seconds,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/seconds);
 const oval=(a,b,w,h,r,alpha,col='236,193,116')=>{
   ctx.save();ctx.translate(a,b);ctx.scale(w,h);glow(0,0,r,'rgba('+col+','+alpha+')');ctx.restore();
 };
 const crest=(a,b,v,color='245,196,116',radius=13)=>glow(a,b,radius,'rgba('+color+','+(v)+')');
 const trail=(a,b,c,d,v,col='234,189,112')=>{
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);
   ctx.lineWidth=1.7;ctx.lineCap='round';ctx.strokeStyle='rgba('+col+','+v+')';ctx.stroke();
 };
 if(p.kind==='w02'){
   const [a,b]=points[1],u=rise(5.8,.2);
   oval(a,b,2.15,.24,31,.09+.29*u);
   crest(x,y,.09+.35*rise(5.8,1.05)**2,'246,198,105',25);
 }else if(p.kind==='w03'){
   for(const [i,[a,b]] of points.entries()){
     const u=(t*.26+i*.31)%1,v=Math.sin(Math.PI*u);
     oval(a-16*u,b+11*u,1.65,.32,9+30*u,.41*v);
     trail(a,b,a-32*u,b+13*u,.32*v);
   }
 }else if(p.kind==='c02'){
   for(const [i,[a,b]] of points.entries()){
     for(let k=0;k<2;k++){
       const u=(t*.34+k*.5+i*.17)%1;
       ctx.beginPath();ctx.ellipse(a,b,3+52*u,1+12*u,-.02,0,TAU);
       ctx.strokeStyle='rgba(218,211,162,'+(.48*Math.sin(Math.PI*u)*(1-u))+')';ctx.lineWidth=1.45;ctx.stroke();
     }
   }
 }else if(p.kind==='c03'||p.kind==='p03'){
   for(const [i,[a,b]] of points.entries()){
     const v=rise(5.6,i*1.5+.3)**5;
     oval(a,b,p.kind==='c03'?1.55:1,.46,25,.065+.42*v);
     crest(a,b,.34*v,'252,210,136',12);
   }
 }else if(p.kind==='s02'){
   for(let i=0;i<2;i++){
     const [a,b]=points[i*2],[c,d]=points[i*2+1],u=rise(5.8,.45+i*.8);
     const px=a+(c-a)*(.16+.69*u),py=b+(d-b)*(.16+.69*u);
     oval(px,py,.58,1.43,16,.08+.39*Math.sin(Math.PI*u),'220,222,209');
   }
   const [wa,wb]=points[4];oval(wa,wb,1.5,.16,26,.055+.21*rise(6.8,.3),'199,199,180');
 }else if(p.kind==='s03'){
   for(let i=0;i<22;i++){
     const u=(t*(.36+(i%3)*.06)+i*.293)%1;
     const a=x-147+(i*83)%278+26*u,b=y-153+(i*47)%274+77*u;
     trail(a,b,a+3+(i%3),b+12+i%8,.29*Math.sin(Math.PI*u),'191,197,194');
   }
   oval(x,y,1.35,.42,50,.055+.22*rise(6.6,.9),'208,197,176');
 }else if(p.kind==='p02'){
   // Follow the painted ribbon. The coins and the art stay fixed.
   const n=p.ribbon.length,now=t*n/6.2;
   for(let i=0;i<20;i++){
     const u=i/19,k=(now+2*n-u*.62)%n,seg=p.ribbon[Math.floor(k)],m=k%1,f=1-m;
     const [a,b]=b5px([0,1].map(j=>f**3*seg[0][j]+3*f*f*m*seg[1][j]+3*f*m*m*seg[2][j]+m**3*seg[3][j]));
     const v=Math.max(0,Math.sin(Math.PI*u))**2;
     crest(a,b,.28*v,'247,196,94',5+3*v);
   }
 }
}

const batchFive={
 w02:{name:'權杖二',number:'II',en:'TWO OF WANDS',upright:['比較兩條路再選','寫下每個選擇會讓你得到什麼、放下什麼，再決定先試哪一條。'],reversed:['先試一小步','如果計畫一直改不完，選一件做錯也能回頭的事，先試一次。']},
 w03:{name:'權杖三',number:'III',en:'THREE OF WANDS',upright:['讓做好的事走出去','把成果交給一位能給具體意見的人，約好何時回來看結果。'],reversed:['確認卡在哪裡','進度沒回來，不見得是方向錯。先問清楚手上的事卡在誰、哪一步。']},
 c02:{name:'聖杯二',number:'II',en:'TWO OF CUPS',upright:['說清楚彼此想要什麼','各說一件在意的事，看看能不能做出兩人都願意的安排。'],reversed:['不必急著說沒事','選一件不對等的地方談清楚。先說自己的感受，不替對方猜理由。']},
 c03:{name:'聖杯三',number:'III',en:'THREE OF CUPS',upright:['把好事情分給身邊的人','找幫過你的人一起慶祝，就算只是傳一句具體的謝謝也好。'],reversed:['不必勉強合群','想一想哪一種相處讓你耗力，這次可以少答應一件。']},
 s02:{name:'寶劍二',number:'II',en:'TWO OF SWORDS',upright:['找出還少哪個答案','你不必硬選。先寫下一個知道答案後，真的會改變決定的問題。'],reversed:['把一直沒說的顧慮攤開','如果兩邊都不理想，列出你不能接受的代價，再看有沒有第三種做法。']},
 s03:{name:'寶劍三',number:'III',en:'THREE OF SWORDS',upright:['承認這件事讓你難過','不用立刻把它想通。留一點時間，讓自己寫下或說出最難受的那一段。'],reversed:['看見已經緩一點的地方','不用催自己放下。留意最近哪件事沒那麼痛了，繼續做能照顧自己的事。']},
 p02:{name:'錢幣二',number:'II',en:'TWO OF PENTACLES',upright:['先排好兩件事的順序','分清哪件今天要做、哪件能等。留一段空檔，事情有變才轉得過來。'],reversed:['先放下一件不急的事','如果兩頭都快顧不上，改一個期限或交出去，不用再塞進同一天。']},
 p03:{name:'錢幣三',number:'III',en:'THREE OF PENTACLES',upright:['讓各自擅長的事接得起來','先談好誰做哪一段，以及做到什麼程度才交棒。'],reversed:['先對齊做完的標準','如果大家都很忙卻沒接上，拿一個具體例子，確認每個人想交付的是不是同一件事。']}
};

const b6px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchSixFx={
 // ART_ANCHORS
 s04:{points:[[125,134],[162,193],[199,256],[222,346]]},
 p04:{points:[[179,58],[182,218],[120,443],[239,443]],radius:[41,39,47,47]},
 w04:{points:[[78,190],[179,225],[284,190]]},
 c04:{points:[[196,197],[185,188],[207,201]]},
 c05:{points:[[83,364],[111,411],[87,469],[117,179]]},
 p05:{points:[[250,248],[254,412]]},
 s05:{points:[[58,281],[100,281],[137,278],[235,392],[230,426],[237,172]]},
 w05:{points:[[104,126],[135,155],[180,106],[223,154],[255,125]]},
};
for(const [id,fx] of Object.entries(batchSixFx))majorScenes[id]={kind:id,batch:6,light:b6px(fx.points[0]),curves:[],mist:[],...fx};
function batchSixLight(t,p){
 const q=(period,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/period),a=p.points.map(b6px);
 const [x,y]=a[0];
 const soft=(x,y,rx,ry,opacity,rgb='240,189,112',angle=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
   glow(0,0,1,'rgba('+rgb+','+opacity+')');ctx.restore();
 };
 const line=(x,y,X,Y,opacity,rgb='235,204,153',w=1.4)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.lineCap='round';
   ctx.strokeStyle='rgba('+rgb+','+opacity+')';ctx.stroke();
 };
 if(p.kind==='w04'){
   // Light passes under the cloth between the wands; no prop moves.
   a.forEach(([u,v],i)=>soft(u,v,36,26,.058+.32*q(6.4,.8*i)**3));
 }else if(p.kind==='w05'){
   // A few airborne gold motes near the staves, without contact or flashes.
   a.forEach(([u,v],i)=>{
     for(let k=0;k<2;k++){
       const f=(t*.37+i*.217+k*.41)%1;
       soft(u+(i-1.5)*5*f,v-29*f,4+k,4+k,.54*Math.sin(Math.PI*f)**2);
     }
     soft(u,v,20,23,.077+.2*q(6.3,i*.66)**3);
   });
 }else if(p.kind==='c04'){
   const f=q(7.2,.2);
   soft(x,y,31,23,.07+.32*f);
   for(const [i,[u,v]] of a.slice(1).entries()){
     soft(u+18*Math.sin(TAU*t/7.2+i),v,29,12,.10+.16*q(7.2,i*.8),'186,183,127',-.34);
   }
 }else if(p.kind==='c05'){
   a.slice(0,-1).forEach(([u,v],i)=>{
     const f=(t*.31+i*.27)%1;
     soft(u+19*f,v+10*f,8+17*f,3+7*f,.49*Math.sin(Math.PI*f),'212,186,143',.22);
   });
   const [u,v]=a.at(-1);soft(u,v,30,16,.04+.23*q(7.3,.5));
 }else if(p.kind==='s04'){
   const f=q(8.4,.3);
   a.forEach(([u,v],i)=>soft(u+12*f,v+8*f,31+10*i,13+i*2,.065+.23*f,'216,207,177',-.48));
   for(let i=0;i<8;i++){
     const u=(t*.18+i*.211)%1;
     soft(x+(i%4)*15-20+11*u,y-20+59*u,3,3,.35*Math.sin(Math.PI*u),'222,207,174');
   }
 }else if(p.kind==='s05'){
   const f=q(6.2,.9);
   a.slice(0,-1).forEach(([u,v],i)=>soft(u,v,20,7,.07+.34*q(5.8,i*.75)**3,'214,198,165',i%2?.55:-.52));
   const [u,v]=a.at(-1);soft(u+25*f,v,62,9,.06+.24*f,'192,197,186',-.12);
 }else if(p.kind==='p04'){
   a.forEach(([u,v],i)=>{
     const k=TAU*t/7.5+i*.66;
     soft(u+p.radius[i]*Math.cos(k),v+p.radius[i]*Math.sin(k),14,7,.12+.26*q(7.5,i*.5),'246,193,106',k+Math.PI/2);
   });
 }else if(p.kind==='p05'){
   soft(x,y,42,50,.072+.29*q(7.4,.6));
   const [u,v]=a[1];soft(u,v,48,13,.05+.24*q(7.4,1.7),'226,184,121');
   for(let i=0;i<24;i++){
     const f=(t*(.15+.023*(i%3))+.271*i)%1;
     const j=39+(i*97)%420+37*f,k=63+(i*77)%575+68*f;
     line(j,k,j+1.2,k+2.3,.31*Math.sin(Math.PI*f),'221,225,217',1.5+(i%4===0?.9:0));
   }
 }
}

const batchSix={
 w04:{name:'權杖四',number:'IV',en:'FOUR OF WANDS',upright:['停下來慶祝一件做完的事','不必等全部忙完。找一起做的人，為這次的進展留個小小的記號。'],reversed:['先把界線說開','如果聚在一起反而累，說清楚你能參與多少，不用勉強做足場面。']},
 w05:{name:'權杖五',number:'V',en:'FIVE OF WANDS',upright:['先約定怎麼比','每個人的想法都不一樣。先說好共同目標和判斷方式，不必急著辯贏。'],reversed:['有分歧就直接說','把不滿寫成一個具體問題。不要讓大家表面同意，回頭各做各的。']},
 c04:{name:'聖杯四',number:'IV',en:'FOUR OF CUPS',upright:['先分清是不想要，還是太累','暫停一下再回頭看。現在不必勉強答應，也不用急著拒絕。'],reversed:['再看看之前沒接的機會','挑一件低負擔的事重新試試。你可以只接受一小部分，不必全盤答應。']},
 c05:{name:'聖杯五',number:'V',en:'FIVE OF CUPS',upright:['讓遺憾有地方放','失去的東西不用假裝沒事。等能喘口氣，再看看有哪些人或事仍然在。'],reversed:['帶走還能留住的東西','只選一件你想繼續照顧的事。往前走不代表你得忘掉過去。']},
 s04:{name:'寶劍四',number:'IV',en:'FOUR OF SWORDS',upright:['留一段真的能休息的時間','把不急的通知關掉。重要的決定可以等精神好一點再做。'],reversed:['回來時先做一件事','如果已休息夠了，就從短小的工作試著恢復，不用一下把所有欠的進度補完。']},
 s05:{name:'寶劍五',number:'V',en:'FIVE OF SWORDS',upright:['想清楚贏了要付什麼代價','離開爭執一下，問自己這件事值得把關係或下一次合作賠進去嗎？'],reversed:['先修能修的部分','可以承認一句說重了的話，但不用因此放掉應守的界線。']},
 p04:{name:'錢幣四',number:'IV',en:'FOUR OF PENTACLES',upright:['先定你想守住的底線','列出這週一定要保留的時間或資源。底線以外，再留一點可以調整的空間。'],reversed:['放下已經沒有用的防備','檢查你留住某樣東西的理由還在不在。先試著釋出一小部分。']},
 p05:{name:'錢幣五',number:'V',en:'FIVE OF PENTACLES',upright:['把需要的幫忙說清楚','找一個可信的人，明確說出哪一件事需要幫忙，不必等到全都撐不住。'],reversed:['先接住一個可行的支援','如果有門已經開了一點，先問清楚可以怎麼用，再決定要不要走進去。']}
};

const b7px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchSevenFx={
 // ART_ANCHORS
 c06:{points:[[44,318],[103,335],[161,343],[227,354],[299,371],[176,181],[181,449]]},
 w06:{points:[[239,92],[161,401]]},
 p06:{points:[[166,295],[196,313]]},
 w07:{points:[[97,427],[164,395],[235,375],[302,359]]},
 s06:{points:[[97,374],[152,352],[220,330],[294,313]]},
 c07:{points:[[65,134],[181,135],[294,134],[181,250],[64,386],[181,388],[296,386]]},
 s07:{points:[[110,172],[214,206],[272,338]]},
 p07:{points:[[105,109],[197,75],[297,118],[111,185],[198,198],[305,201],[308,291]]},
};
for(const [id,fx] of Object.entries(batchSevenFx))majorScenes[id]={kind:id,batch:7,light:b7px(fx.points[0]),curves:[],mist:[],...fx};
function batchSevenLight(t,p){
 const points=p.points.map(b7px),[x,y]=points[0];
 const q=(cycle,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/cycle);
 const oval=(x,y,rx,ry,c,a,angle=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);glow(0,0,1,'rgba('+c+','+a+')');ctx.restore();
 };
 const edge=(x,y,X,Y,c,a,w=1.4)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineCap='round';ctx.lineWidth=w;
   ctx.strokeStyle='rgba('+c+','+a+')';ctx.stroke();
 };
 if(p.kind==='w06'){
   const phase=TAU*t/6.5;
   oval(x+18*Math.cos(phase),y+14*Math.sin(phase),22,14,'233,199,124',.08+.36*q(6.5,1)**2);
   const [u,v]=points[1]; cloud(u+17*Math.sin(phase*.8),v+11*q(7.7),133,27,-.13,.26);
 }else if(p.kind==='w07'){
   const u=q(7.2,1);
   points.forEach(([a,b],i)=>{
     cloud(a-21+28*u,b+12*Math.sin(TAU*t/7.2+i*.37),84,35,-.18,.25+.13*u);
   });
   oval(x+29*u,y-21*u,37,17,'231,177,96',.07+.22*q(8.1,1.2));
 }else if(p.kind==='c06'){
   points.forEach(([a,b],i)=>{
     for(let j=0;j<3;j++){
       const u=(t*.33+i*.187+j*.31)%1;
       oval(a+6*Math.sin(4*u+i+j),b-24*u,3+j*.3,2.7,'247,209,153',.5*Math.sin(Math.PI*u)**2);
     }
   });
   const [u,v]=points.at(-1);cloud(u-29+49*q(7.1),v,116,38,-.08,.32);
 }else if(p.kind==='c07'){
   points.forEach(([a,b],i)=>{
     const u=q(7.3,i*.76);
     cloud(a-21+47*u,b+11,76,41,-.11,.15+.29*q(7.3,.63+i*.76));
     oval(a,b-9,27,20,'231,185,116',.05+.27*u**4);
   });
 }else if(p.kind==='s06'){
   points.forEach(([a,b],i)=>{
     for(let j=0;j<2;j++){
       const u=(t*.30+i*.21+j*.47)%1;
       ctx.beginPath();ctx.ellipse(a,b+24*u,6+56*u,1.4+8*u,-.09,Math.PI*.14,Math.PI*.86);
       ctx.strokeStyle='rgba(199,198,177,'+(.56*Math.sin(Math.PI*u)*(1-u))+')';ctx.lineWidth=1.7;ctx.stroke();
     }
   });
 }else if(p.kind==='s07'){
   points.forEach(([a,b],i)=>{
     const u=q(7.7,1+i*1.5);
     cloud(a-45+90*u,b+11*Math.sin(TAU*t/7.7+i),128,33,-.22,.31);
   });
   const [a,b]=points.at(-1);oval(a+18*q(7.7),b,47,12,'216,190,141',.07+.20*q(7.7,1.85),.14);
 }else if(p.kind==='p06'){
   const [a,b]=points[1];
   for(let j=0;j<10;j++){
     const u=(t*.29+j*.091)%1;
     oval(x+(a-x)*u,y+(b-y)*u-18*Math.sin(Math.PI*u),5,4,'249,198,104',.38*Math.sin(Math.PI*u)**2);
   }
   oval(a,b,31,23,'238,184,112',.045+.29*q(6.7,2.6)**3);
 }else if(p.kind==='p07'){
   points.forEach(([a,b],i)=>{
     const u=q(8.7,i*.64);
     oval(a+12*Math.sin(TAU*t/8.7+i*.51),b,23,11,'229,185,105',.04+.32*u**3,-.42);
   });
 }
}

const batchSeven={
 w06:{name:'權杖六',number:'VI',en:'SIX OF WANDS',upright:['大方收下肯定','有人看見你的成果，就讓那句肯定落下來。也記得說出有哪些人出了力。'],reversed:['別把進度交給掌聲決定','就算這次沒人注意，也可以記下做到哪裡、下一步怎麼走。']},
 w07:{name:'權杖七',number:'VII',en:'SEVEN OF WANDS',upright:['守住重要的一條線','說清楚你不能讓的是什麼。其他部分能談，就不必全守。'],reversed:['不用每一場都接','把讓你最累的拉扯寫下來。挑一場退出或交給更適合的人。']},
 c06:{name:'聖杯六',number:'VI',en:'SIX OF CUPS',upright:['拿回一件曾讓你開心的小事','想想以前哪件事不用努力表現也會做。今天留一點時間給它。'],reversed:['回憶可以留著，做法可以換','分辨你懷念的是哪種感受，試著用現在的方式找回來。']},
 c07:{name:'聖杯七',number:'VII',en:'SEVEN OF CUPS',upright:['從很多想法裡選一個先試','先剔除缺時間或缺資源的選項。留下的一個，今天找證據驗證。'],reversed:['選了，就替它留時間','把兩個這週不做的選項移到以後。空下來的時間給已選的那一個。']},
 s06:{name:'寶劍六',number:'VI',en:'SIX OF SWORDS',upright:['想走出去，先找能靠岸的地方','決定要離開哪種消耗，也先確認接下來有誰或什麼能幫你過渡。'],reversed:['先看是什麼讓你走不動','別只怪自己猶豫。列出一件要收尾的事和一件不用再帶走的事。']},
 s07:{name:'寶劍七',number:'VII',en:'SEVEN OF SWORDS',upright:['先想哪些事值得明說','做事可以低調，但涉及別人的決定，先確認對方知道必要的資訊。'],reversed:['把沒說清楚的部分補上','找一個適合的時點，直接說出你改了什麼、為什麼改。']},
 p06:{name:'錢幣六',number:'VI',en:'SIX OF PENTACLES',upright:['有餘力就給具體的幫忙','問對方最需要哪一種支援，說清楚你能負擔多少。'],reversed:['別讓幫忙變成還不完的人情','確認有沒有沒說明的期待。有不對等的地方，可以重新談條件。']},
 p07:{name:'錢幣七',number:'VII',en:'SEVEN OF PENTACLES',upright:['用看得見的進展決定要不要等','對照你投入的時間和已經長出的成果。值得等的事，替它訂個回頭檢查的日期。'],reversed:['別只因為投了很多就一直等','找一個方式少做一點或換方向，看看成果有沒有比較靠近你要的。']}
};

const b8px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchEightFx={
 // ART_ANCHORS
 c09:{points:[[78,52],[180,52],[281,52],[281,147],[180,147],[78,147],[78,241],[180,241],[281,241]]},
 w08:{points:[[36,47],[209,47],[36,118],[209,118],[36,188],[209,188],[36,259],[209,259]],vector:[148,50]},
 c08:{points:[[97,279],[162,246],[211,211],[268,175]]},
 s09:{points:[[220,69],[236,122],[215,196],[247,225],[245,265],[231,320]]},
 p08:{points:[[178,232]]},
 s08:{points:[[177,399],[181,340],[204,297]]},
 p09:{points:[[162,154],[199,70],[250,69],[301,69],[199,129],[250,130],[301,129],[198,192],[250,191],[301,190]]},
 w09:{points:[[44,171],[156,150],[178,153],[201,151],[226,151],[257,152],[285,152],[310,153],[338,153]]},
};
for(const [id,fx] of Object.entries(batchEightFx))majorScenes[id]={kind:id,batch:8,light:b8px(fx.points[0]),curves:[],mist:[],...fx};
function batchEightLight(t,p){
 const a=p.points.map(b8px),[x,y]=a[0];
 const q=(cycle,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/cycle);
 const soft=(x,y,rx,ry,o,c='240,194,118',angle=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
   glow(0,0,1,'rgba('+c+','+o+')');ctx.restore();
 };
 if(p.kind==='w08'){
   const [dx,dy]=p.vector??[60,40],ang=Math.atan2(dy,dx);
   for(const [i,[u,v]] of a.entries()){
     const f=(t*.33+i*.155)%1;
     soft(u+dx*f,v+dy*f,24+8*f,3+5*f,.47*Math.sin(Math.PI*f)**2,'237,194,127',ang);
   }
 }else if(p.kind==='w09'){
   const period=6.2;
   for(const [i,[u,v]] of a.slice(1).entries()){
     soft(u,v,10,15,.06+.34*q(period,i*.39)**4);
   }
   soft(x,y,37,20,.07+.26*q(7.3,2.1),'233,177,94',-.26);
 }else if(p.kind==='c08'){
   for(const [i,[u,v]] of a.entries()){
     const f=q(8.8,i*.91);
     cloud(u+(f-.5)*61,v-24*f,104-i*14,38,-.32,.2+.2*f);
   }
   soft(x,y,55,22,.05+.27*q(8.8,2),'222,185,126',-.18);
 }else if(p.kind==='c09'){
   for(const [i,[u,v]] of a.entries()){
     const lap=(t/7.4+i/9)%1,f=Math.sin(Math.PI*lap)**8;
     soft(u,v,25,8,.052+.44*f);
   }
 }else if(p.kind==='s08'){
   for(const [i,[u,v]] of a.entries()){
     const f=q(7.5,i*.92);
     soft(u-10+19*f,v-45*f,30-i*3,13,.05+.31*f,'205,208,198',-.38);
     cloud(u-21+34*f,v-21*f,89,28,-.12,.23+.12*f);
   }
 }else if(p.kind==='s09'){
   for(const [i,[u,v]] of a.entries()){
     const f=q(8.1,.8+i*.62);
     soft(u-14+25*f,v+10*f,34,15,.06+.33*f,'206,199,174',.11);
   }
 }else if(p.kind==='p08'){
   soft(x,y,33,14,.075+.37*q(6.1,.2)**2);
   for(let i=0;i<12;i++){
     const f=(t*.39+i*.177)%1;
     soft(x+(i-6)*5*f,y-22*f+15*f*f,3+(i%3)*.5,2.5,.49*Math.sin(Math.PI*f)**2);
   }
 }else if(p.kind==='p09'){
   for(const [i,[u,v]] of a.entries()){
     const f=q(8.1,.68*i);
     soft(u+14*f,v-11*f,26,13,.05+.3*f**3,'233,196,113',-.34);
   }
 }
}

const batchEight={
 w08:{name:'權杖八',number:'VIII',en:'EIGHT OF WANDS',upright:['趁事情順的時候把握一步','先做最能推進的一件事，再把消息給需要接手的人。'],reversed:['快不等於要一起做','找出哪兩件事有先後。把第一件做完，再催第二件。']},
 w09:{name:'權杖九',number:'IX',en:'NINE OF WANDS',upright:['守住最後這一段，也留力氣','分清非你不可的事和能交出去的事。撐得住不代表要硬撐。'],reversed:['把長期在撐的事說出來','如果一直緊繃，先排一次休息，或請人接手一段，不用等到出事。']},
 c08:{name:'聖杯八',number:'VIII',en:'EIGHT OF CUPS',upright:['可以離開已經不適合的事','先安排一個有退路的小步驟，看看離開後你想把時間留給什麼。'],reversed:['分清是想留下，還是怕改變','寫下若再留一段時間，你需要看到哪一個具體改變。']},
 c09:{name:'聖杯九',number:'IX',en:'NINE OF CUPS',upright:['讓自己好好享受這件事','先停一下，說出現在已經滿意的地方。不用馬上把它換成下一個目標。'],reversed:['看看還在追什麼','如果做到以後還是不滿意，問自己缺的究竟是成果，還是一種感受。']},
 s08:{name:'寶劍八',number:'VIII',en:'EIGHT OF SWORDS',upright:['從能做的一小步開始','列出哪些限制是真的、哪些還沒確認。挑一個可以低成本問清楚的先處理。'],reversed:['發現有路，就先往前一點','不用一次解開所有限制。用一個小行動看看選擇有沒有變多。']},
 s09:{name:'寶劍九',number:'IX',en:'NINE OF SWORDS',upright:['先把擔心寫到紙上','把已發生的事和還沒發生的念頭分開。今天只處理其中一件能做的事。'],reversed:['不用自己反覆想完','挑一件最卡住的事，找一個信得過的人談，不一定要先想好答案。']},
 p08:{name:'錢幣八',number:'VIII',en:'EIGHT OF PENTACLES',upright:['今天只練一個細節','挑一處能反覆做的地方，記下這次和上次的差別。'],reversed:['別把反覆做當成有進步','如果同樣的問題一直出現，先停下來換個做法，再練下一次。']},
 p09:{name:'錢幣九',number:'IX',en:'NINE OF PENTACLES',upright:['用你已經累積下來的餘裕','為自己安排一件能享受成果的事，不必向別人證明這個成果。'],reversed:['自由不等於每件事都得自己來','看哪一件事花的力氣比它值得的多，考慮交出去或降低標準。']}
};

const b9px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchNineFx={
 // ART_ANCHORS
 c10:{points:[[81,197],[175,215],[278,202]]},
 s11:{points:[[167,94],[229,446],[270,401],[305,356]]},
 p10:{points:[[79,197],[282,196],[216,190]]},
 c11:{points:[[218,225],[222,212]]},
 w11:{points:[[176,88],[159,419]]},
 p11:{points:[[268,240],[244,255],[294,299]]},
 w10:{points:[[267,124],[226,383],[210,419],[194,458]]},
 s10:{points:[[179,445],[185,468]]},
};
for(const [id,fx] of Object.entries(batchNineFx))majorScenes[id]={kind:id,batch:9,light:b9px(fx.points[0]),curves:[],mist:[],...fx};
function batchNineLight(t,p){
 const a=p.points.map(b9px),[x,y]=a[0];
 const q=(cycle,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/cycle);
 const soft=(x,y,rx,ry,o,c='240,194,118',angle=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
   glow(0,0,1,'rgba('+c+','+o+')');ctx.restore();
 };
 if(p.kind==='w10'){
   soft(x,y,54,23,.05+.33*q(7.7,1.5)**2,'254,191,110');
   for(const [i,[u,v]] of a.slice(1).entries()){
     const f=(t*.29+i*.34)%1;
     soft(u-16*f,v+12*f,14+12*f,4+4*f,.39*Math.sin(Math.PI*f)**2,'220,170,95',-.26);
   }
 }else if(p.kind==='c10'){
   a.forEach(([u,v],i)=>{
     const f=q(8.2,i*.42);
     soft(u+(i-1)*24*f,v+8*f,39+17*f,9+6*f,.07+.27*f,'231,193,137',.07*(i-1));
   });
 }else if(p.kind==='s10'){
   const f=q(9.3,1.15);
   soft(x,y,113,28,.06+.31*f,'242,180,106');
   soft(x,y,65,9,.09+.27*f,'251,216,147');
   if(a.length>1){let [u,v]=a[1];cloud(u-20+42*f,v+5*f,120,30,-.14,.26);}
 }else if(p.kind==='p10'){
   for(const [i,[u,v]] of a.entries()){
     soft(u,v,29+i*7,19+i*6,.07+.33*q(7.7,i*.94)**2,'244,181,102');
   }
 }else if(p.kind==='w11'){
   soft(x,y,34,12,.08+.38*q(6.4,.92)**2,'243,190,104',-.31);
   const [u,v]=a[1];
   for(let i=0;i<13;i++){
     const f=(t*.29+i*.177)%1;
     soft(u+(i-6)*5*f,v-22*f,3.6,3.2,.46*Math.sin(Math.PI*f)**2,'246,182,112');
   }
 }else if(p.kind==='c11'){
   for(let i=0;i<3;i++){
     const f=(t*.32+i/3)%1;
     ctx.beginPath();ctx.ellipse(x,y,5+23*f,1+5*f,0,.1,TAU-.1);
     ctx.strokeStyle='rgba(231,198,143,'+(.47*Math.sin(Math.PI*f)*(1-f))+')';ctx.lineWidth=1.45;ctx.stroke();
   }
   if(a.length>1){let [u,v]=a[1];soft(u,v,21,12,.05+.29*q(6.9,.8),'245,181,98',-.27);}
 }else if(p.kind==='s11'){
   soft(x,y,10,28,.08+.39*q(6.7,.75)**3,'218,220,207',.16);
   for(const [i,[u,v]] of a.slice(1).entries()){
     const f=(t*.29+i*.32)%1;soft(u+42*f,v-17*f,33,5,.37*Math.sin(Math.PI*f)**2,'199,198,158',-.24);
   }
 }else if(p.kind==='p11'){
   const [u,v]=a[1],f=q(7.6,.85);
   soft(x,y,31,13,.08+.41*f,'245,196,113',-.10);
   soft(u,v,46,24,.055+.23*q(7.6,1.8),'240,192,134');
   if(a.length>2){let [u,v]=a[2];cloud(u+36*f,v,94,37,-.19,.28);}
 }
}

const batchNine={
 w10:{name:'權杖十',number:'X',en:'TEN OF WANDS',upright:['不用把每一件事都背到底','挑一件能交給別人或晚點做的事，把力氣留給最重要的部分。'],reversed:['放下一件，才有空重新分工','說清楚哪件事你現在做不完。可以改期限、改範圍，不要只是再撐一下。']},
 c10:{name:'聖杯十',number:'X',en:'TEN OF CUPS',upright:['替你在乎的人留一個位置','約一個彼此都舒服的碰面，不必等到有特別的理由。'],reversed:['別要求每個人都用同一種方式相處','找出你們真正能共享的一件事。其他差異可以先留著。']},
 s10:{name:'寶劍十',number:'X',en:'TEN OF SWORDS',upright:['有些事不需要再補救一次','承認這一段已到盡頭。把還要交代的事處理完，留時間喘口氣。'],reversed:['先看你從哪裡能站起來','不用證明已經沒事。今天只找回一件做得到的日常小事。']},
 p10:{name:'錢幣十',number:'X',en:'TEN OF PENTACLES',upright:['把能留下的東西整理好','選一件能長期受用的做法，記下來、教給人，或放到大家找得到的地方。'],reversed:['先談清資源怎麼用','跟會受影響的人確認誰負責、誰能使用。別把原本沒說清的條件當成共識。']},
 w11:{name:'權杖侍者',number:'侍者',en:'PAGE OF WANDS',upright:['抓住第一個想試的點','不要先做整個計畫。找一個今天能做、能快速看到結果的小嘗試。'],reversed:['想法太多，先留一個','其他點子記下來就好。今天只選一件真的能開始的。']},
 c11:{name:'聖杯侍者',number:'侍者',en:'PAGE OF CUPS',upright:['留意一個意外的感受','把好奇或感動的地方記下來，說給一位願意聽的人。'],reversed:['先承認自己在意','不必拿玩笑帶過。先把真正的感受寫成一句話，再決定要不要說。']},
 s11:{name:'寶劍侍者',number:'侍者',en:'PAGE OF SWORDS',upright:['用一個好問題開始','你看到的和你猜的未必一樣。先問一個能獲得具體答案的問題。'],reversed:['別急著轉述還沒確認的事','先找原始說法，再看有沒有哪個關鍵細節被省掉。']},
 p11:{name:'錢幣侍者',number:'侍者',en:'PAGE OF PENTACLES',upright:['用固定的小步驟練出手感','挑一個能每天重複的動作，明天再做一次，比一次做到完美更實際。'],reversed:['把起步門檻降一點','如果一直準備卻沒有開始，就選一個十分鐘內能做完的版本。']}
};

const b10px=([x,y])=>[13+x*494/360,13+y*754/540];
const batchTenFx={
 // ART_ANCHORS
 w14:{points:[[338,149],[278,283]]},
 p12:{points:[[270,169],[285,251],[280,341]]},
 c13:{points:[[207,170],[291,218]]},
 c14:{points:[[154,153],[92,461],[180,482],[267,443]]},
 p14:{points:[[171,209],[97,411]]},
 w12:{points:[[219,466],[132,438],[83,422]]},
 w13:{points:[[282,112],[89,94]]},
 s14:{points:[[199,251],[200,443],[117,108]]},
 s13:{points:[[154,250],[158,445],[288,202]]},
 s12:{points:[[75,383],[154,419],[248,456]]},
 c12:{points:[[111,404],[218,401],[271,415]]},
 p13:{points:[[191,246],[222,213]]},
};
for(const [id,fx] of Object.entries(batchTenFx))majorScenes[id]={kind:id,batch:10,light:b10px(fx.points[0]),curves:[],mist:[],...fx};
function batchTenLight(t,p){
 const a=p.points.map(b10px),[x,y]=a[0];
 const q=(cycle,delay=0)=>.5-.5*Math.cos(TAU*(t-delay)/cycle);
 const soft=(x,y,rx,ry,o,c='240,194,118',angle=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
   glow(0,0,1,'rgba('+c+','+o+')');ctx.restore();
 };
 const ripple=(x,y,scale,period,phase,col)=>{
   for(let i=0;i<3;i++){
    const u=(t/period+i/3+phase)%1;
    ctx.beginPath();ctx.ellipse(x,y+scale*8*u,4+scale*43*u,1+scale*7*u,-.12,.13,TAU-.13);
    ctx.lineWidth=1+scale*.5;ctx.strokeStyle='rgba('+col+','+(.5*Math.sin(Math.PI*u)*(1-u))+')';ctx.stroke();
   }
 };
 if(p.kind==='w12'){
   a.forEach(([u,v],i)=>{
    const f=q(6.9,i*.48);
    cloud(u-24+55*f,v+7*f,106,37,-.21,.25+.22*f);
    for(let j=0;j<6;j++){
     const k=(t*.24+i*.26+j*.19)%1;
     soft(u-(j+4)*6*k,v-31*k,3+(j%3),3,.47*Math.sin(Math.PI*k)**2);
    }
   });
 }else if(p.kind==='c12'){
   a.forEach(([u,v],i)=>ripple(u,v,.7+.19*i,3.9,i*.15,'204,210,170'));
 }else if(p.kind==='s12'){
   a.forEach(([u,v],i)=>{
    const f=q(7.1,i*.74);
    cloud(u+50-100*f,v-20*f,154,32,-.19,.34);
    soft(u+48-96*f,v-16*f,47,5,.07+.3*f,'206,214,200',-.19);
   });
 }else if(p.kind==='p12'){
   a.forEach(([u,v],i)=>{
    const f=q(9.1,i*.84);cloud(u-42+84*f,v+8*f,130+17*i,35,-.16,.19+.19*f);
   });
 }else if(p.kind==='w13'){
   const f=q(6.6,.84);
   soft(x,y,29+11*f,25+10*f,.08+.35*f**2);
   const [u,v]=a[1];soft(u,v,28,12,.04+.22*q(6.6,2.1));
 }else if(p.kind==='c13'){
   const [u,v]=a[1];
   ripple(u,v,.95,4.5,.2,'205,212,175');
   soft(x-6+17*q(6.9),y,22,10,.07+.25*q(6.9,1.5),'231,208,151');
 }else if(p.kind==='s13'||p.kind==='s14'){
   const [u,v]=a[1],dx=u-x,dy=v-y,f=q(7.9,.5);
   soft(x+dx*f,y+dy*f,6.5,29,.08+.39*q(7.9,.37)**2,'216,223,214',-Math.atan2(dx,dy));
   const [cx,cy]=a[2];cloud(cx+32*f,cy,110,33,-.18,.26);
 }else if(p.kind==='p13'){
   const [u,v]=a[1],f=q(8,1.19);
   soft(u+(x-u)*f,v+(y-v)*f,31,15,.065+.34*f**2,'235,192,116',-.36);
   soft(x,y,25,16,.06+.24*q(8,1.93)**4);
 }else if(p.kind==='w14'){
   soft(x,y-9*q(5.9),37,29,.12+.37*q(6.1,1.1)**2,'245,168,72');
   const [u,v]=a[1];soft(u,v,45,12,.07+.27*q(6.1,2.1),'237,184,111',.19);
 }else if(p.kind==='c14'){
   soft(x,y,25,9,.11+.18*q(7.2,.84),'228,203,144');
   a.slice(1).forEach(([u,v],i)=>ripple(u,v,1.07+i*.1,5.4,i*.2,'192,199,181'));
 }else if(p.kind==='p14'){
   const [u,v]=a[1],f=q(8.2,1.04);
   soft(x-14+28*f,y+9*(1-f),29,12,.07+.33*f,'240,183,94',-.2);
   soft(u,v,49,19,.05+.22*q(8.2,2.63),'222,168,95',-.11);
 }
}

const batchTen={
 w12:{name:'權杖騎士',number:'騎士',en:'KNIGHT OF WANDS',upright:['把這股衝勁用在第一步','先動手做最能驗證想法的部分，再決定要不要加快。'],reversed:['慢一點也不會失去機會','不必一有動靜就改方向。替手上的事設一個停下來檢查的點。']},
 c12:{name:'聖杯騎士',number:'騎士',en:'KNIGHT OF CUPS',upright:['用具體的方式表達善意','與其等對方自己懂，不如說清楚你想給什麼、希望怎麼相處。'],reversed:['好聽的話還需要行動','分清別人說過什麼、實際做了什麼。先依你看得見的部分決定。']},
 s12:{name:'寶劍騎士',number:'騎士',en:'KNIGHT OF SWORDS',upright:['先把目標說到一句話','方向清楚就往前做，但動手前先讓會被影響的人知道。'],reversed:['快開口之前先讀一次','如果說出口就難收回，把「我知道」和「我以為」分開，再回應。']},
 p12:{name:'錢幣騎士',number:'騎士',en:'KNIGHT OF PENTACLES',upright:['把固定能做的事做好','先照原本有效的方式做一輪。穩定的成果比臨時加速更有用。'],reversed:['守住節奏，但不用守住舊方法','找一個一直拖慢你的重複步驟，改一次，看看能不能省一點力。']},
 w13:{name:'權杖皇后',number:'皇后',en:'QUEEN OF WANDS',upright:['讓大家看見你在意什麼','挑一件你願意帶頭的事，直接做給大家看，不必等人推你。'],reversed:['不用靠忙碌證明影響力','先退出一件你只是為了被看見才接的事，把手上的重點做完。']},
 c13:{name:'聖杯皇后',number:'皇后',en:'QUEEN OF CUPS',upright:['聽懂感受，不必急著給方法','先問對方是想被聽見，還是想一起想辦法。照他的需要回應。'],reversed:['同理別人，也要照顧自己','如果每次聊完都很累，先說明你現在能陪多久，不必把一切扛下來。']},
 s13:{name:'寶劍皇后',number:'皇后',en:'QUEEN OF SWORDS',upright:['講清楚，不必講重話','先直說你看見的事和需要改的地方，別用評價代替事實。'],reversed:['別讓過去的委屈替你下結論','如果話變得尖銳，先指出這次具體發生什麼，別把舊帳都算進來。']},
 p13:{name:'錢幣皇后',number:'皇后',en:'QUEEN OF PENTACLES',upright:['把照顧變成做得到的安排','替自己或重要的人留一段不容易被擠掉的時間。'],reversed:['先留夠自己的份','如果總是把可用的時間資源送出去，今天留一樣給自己。']},
 w14:{name:'權杖國王',number:'國王',en:'KING OF WANDS',upright:['說清方向，做法留給團隊','告訴大家結果要長什麼樣，讓負責的人選他做得來的方法。'],reversed:['別把推進變成催促','先問清楚事情卡在哪裡，再決定要補人、改期，還是縮小範圍。']},
 c14:{name:'聖杯國王',number:'國王',en:'KING OF CUPS',upright:['心裡有波動，也能好好回應','承認你現在有情緒，再說出一個你明天仍然願意接受的做法。'],reversed:['情緒不用藏到最後一刻','如果撐得很勉強，先說出你需要怎樣的空間或時間，不必裝作若無其事。']},
 s14:{name:'寶劍國王',number:'國王',en:'KING OF SWORDS',upright:['用同一把尺做判斷','先寫出共同標準，再拿實際證據逐條對照；對自己也用同一套。'],reversed:['先確認標準沒有只對別人嚴格','想像換成你站在對方的位置，哪一條你會希望改得更公平？']},
 p14:{name:'錢幣國王',number:'國王',en:'KING OF PENTACLES',upright:['把資源用在能長久維持的事上','做決定前看清楚後續的時間和維護成本，別只看眼前收穫。'],reversed:['不用把擁有的東西都攥緊','檢查有哪項資源放著不用。試著讓可信的人用一小部分，先觀察結果。']}
};

function draw() {
  if(!ctx)return;ctx.clearRect(0,0,W,H);ctx.save();
  ctx.beginPath();ctx.rect(19,19,W-38,H-38);ctx.clip();
  ctx.globalCompositeOperation='screen';
  const cX=shown?PEA[0]:260,cY=shown?PEA[1]:359;
  if(shown&&faceMotion){
    valley(t);flow(t);if(faceMotion.batch===10)batchTenLight(t,faceMotion);else if(faceMotion.batch===9)batchNineLight(t,faceMotion);else if(faceMotion.batch===8)batchEightLight(t,faceMotion);else if(faceMotion.batch===7)batchSevenLight(t,faceMotion);else if(faceMotion.batch===6)batchSixLight(t,faceMotion);else if(faceMotion.batch===5)batchFiveLight(t,faceMotion);else if(faceMotion.batch===4)batchFourLight(t,faceMotion);else if(faceMotion.batch===3)batchThreeLight(t,faceMotion);else if(faceMotion.batch===2)batchLight(t,faceMotion);else if(faceMotion.kind)majorLight(t,faceMotion);else lantern(t);
  }else if(shown){
    cloud(69+Math.sin(t*.64)*22,596+Math.cos(t*.58)*30,224,112,-.50+Math.sin(t*.38)*.18,.49);
    cloud(436+Math.sin(t*.81)*24,109+Math.cos(t*.51)*33,222,114,.55+Math.sin(t*.44)*.16,.45);
    cloud(435+Math.sin(t*.52)*22,618+Math.sin(t*.62)*22,190,92,-.43,.30);
    flow(t);
    pearl(t);
  }else{
    cloud(cX+112*Math.cos(t*.52),cY+45*Math.sin(t*.52),198,100,.35+.32*Math.sin(t*.52),.44);
    cloud(cX+126*Math.cos(t*.52+3.14),cY+77*Math.sin(t*.52+3.14),217,100,-.41+.24*Math.sin(t*.52),.43);
    glow(cX,cY,106,`rgba(223,149,47,${.065+.056*(.5+.5*Math.sin(t*1.7))})`);
  }
  for(let i=0;i<(shown?(faceMotion?9:19):43);i++){
    const a=i*2.399+t*(shown?.68:.66), s=(t*(.039+(i%5)*.008)+i*.173)%1;
    let x,y;
    if(shown&&faceMotion&&!faceMotion.kind&&i>4){x=44+Math.sin(s*4+i*2.8)*35+i*9;y=689-202*s;}
    else if(shown&&i>7){x=260+Math.sin(s*10+i*2.8)*(76+(i%5)*29);y=706-600*s;}
    else{const ring=(shown?34:45)+(i%(shown?8:20))*(shown?5:5.6);x=cX+Math.sin(a)*ring;y=cY+Math.cos(a)*ring*(shown?.58:.72);}
    const radius=.8+(i%5)*.32, alpha=(shown?.58:1)*(.16+.58*(.5+.5*Math.sin(a*1.69+i*.77)));
    ctx.beginPath();ctx.arc(x,y,radius,0,6.2832);ctx.fillStyle=`rgba(255,204,116,${alpha})`;ctx.fill();
    if(i%13===0){glow(x,y,8,'rgba(243,173,79,.24)');}
  }
  if(point&&!faceMotion)glow(260+px*215,390+py*315,92,'rgba(251,183,82,.24)');
  const age=t-showTime;
  // Soft local reflection at the card's existing light anchor. No full-frame flash.
  if(shown&&age>=0&&age<2.4&&(inSpread||matchMedia('(pointer: coarse)').matches)){
    const u=age/2.4,k=Math.sin(Math.PI*u)**1.4;
    const rx=Math.max(44,Math.min(467,cX)),ry=Math.max(42,Math.min(696,cY));
    ctx.save();ctx.translate(rx+22*(u-.5),ry-7*u);ctx.rotate(-.25);ctx.scale(1.7,.48);
    glow(0,0,49,'rgba(239,190,121,'+(.67*k)+')');
    glow(0,0,22,'rgba(253,218,157,'+(.44*k)+')');
    ctx.restore();
  }
  if(shown&&!faceMotion&&age>=0&&age<.7){
    const f=Math.sin(Math.PI*age/.7)**2;
    glow(cX,cY,30+20*age,'rgba(227,159,62,'+(.11*f)+')');
  }
  ctx.restore();
}
function loop(now){
  if(!running||document.hidden){last=0;raf=0;return;}
  if(last&&now-last<28){raf=requestAnimationFrame(loop);return;}
  t+=last?Math.min((now-last)/1000,.065):0;last=now;px+=(aimX-px)*.23;py+=(aimY-py)*.23;draw();raf=requestAnimationFrame(loop);
}
function resume(){if(running&&!raf&&!document.hidden)raf=requestAnimationFrame(loop);}
function updateMotionStatus(){
 const node=get('motionStatus');
 const text=!running?'特效已暫停。':'動效顯示在大牌，上方縮圖不會動。';
 if(node.textContent!==text)node.textContent=text;
}
function motion(v){running=v;card.classList.toggle('motion',v);pause.textContent=v?'暫停特效':'播放特效';updateMotionStatus();pause.setAttribute('aria-pressed',String(!v));if(!v){cancelAnimationFrame(raf);raf=0;last=0;ctx?.clearRect(0,0,W,H);}else resume();}
let ready=Promise.resolve();
async function toggle(){
  if(busy||shown)return;busy=true;card.dataset.busy='true';
  try{
    if(!shown){await ready;if(!front.naturalWidth){status.textContent='樣卡載入失敗，請重新整理。';return;}}
    const move=running&&!reduce.matches&&typeof card.animate==='function';
    let close;
    if(move){
      sheen.animate([{opacity:0,transform:'translateX(-75%)'},{opacity:.58,offset:.38},{opacity:0,transform:'translateX(68%)'}],{duration:450,easing:'cubic-bezier(.2,.55,.28,1)'});
      close=card.animate([{transform:'translateY(0) scaleX(1)'},{transform:'translateY(-5px) scaleX(.045)'}],{duration:175,easing:'cubic-bezier(.42,0,.78,.65)',fill:'forwards'});await close.finished.catch(()=>{});
    }
    shown=!shown;back.classList.toggle('off',shown);get('backmark').classList.toggle('off',shown);front.classList.toggle('off',!shown);get('caption').classList.toggle('off',!shown);
    const label=shown?'已翻開':'翻開';card.setAttribute('aria-label',label);flip.textContent=label;status.textContent=shown?'已翻開：'+(front.dataset.cardName||'VI 戀人'):'已翻回牌背';
    if(shown)showTime=t;
    if(move){
      const open=card.animate([{transform:'translateY(-5px) scaleX(.045)'},{transform:'translateY(0) scaleX(1)'}],{duration:265,easing:'cubic-bezier(.13,.77,.32,1)'});
      close.cancel();await open.finished.catch(()=>{});
    }
  }finally{busy=false;card.dataset.busy='false';spreadCommit();singleCommit();}
}
const poses=[...document.querySelectorAll('[name=pose]')];
const selectors=[...document.querySelectorAll('[data-choice]')];
const cardTitle=document.querySelector('#caption strong'),cardIndex=document.querySelector('#caption span');
const eyebrow=document.querySelector('.eyebrow'),heading=document.querySelector('h1');
const read=get('reading'),readTitle=get('readingTitle'),readText=get('readingText');
const orientationSeal=get('orientationSeal');
const cards={
 lovers:{name:'戀人',number:'VI',en:'THE LOVERS',motion:null,
  upright:['想要的方向接近','找個時間聊聊，彼此最看重的是什麼？先確認這件事，再做共同的決定。'],
  reversed:['在意的事還沒說開','在答應之前，先想想你是真的想要，還是怕讓對方失望。']},
 hermit:{name:'隱者',number:'IX',en:'THE HERMIT',motion:globalThis.hermitMotion,
  upright:['先弄清自己想怎麼走','留一點不被打擾的時間，把真正重要的事寫下來。先做一件你能掌握的小事。'],
  reversed:['別把自己關得太久','如果同一件事已經想了很久，找一個信任的人說說看。不用等到想通了才開口。']}
};
Object.assign(cards,{
 fool:{name:'愚者',number:'0',en:'THE FOOL',motion:majorScenes.fool,
  upright:['先跨出一小步','不必看清整條路。選一個成本低、隨時能回頭的做法，今天試一次。'],
  reversed:['先看清落腳處','想做不等於得立刻做。把最可能出錯的一件事想清楚，再出發。']},
 magician:{name:'魔術師',number:'I',en:'THE MAGICIAN',motion:majorScenes.magician,
  upright:['用手上已有的東西開始','盤點能用的人、時間和工具，挑一樣拿來做出第一個看得見的成果。'],
  reversed:['先做一件你答應過的事','別同時把每件事說得太滿。把承諾縮到你今天做得到的範圍。']},
 priestess:{name:'女祭司',number:'II',en:'THE HIGH PRIESTESS',motion:majorScenes.priestess,
  upright:['給自己一點安靜','先分清你已知道的事，和你仍在猜的事。再留意哪個細節一直被忽略。'],
  reversed:['別把猜測當成答案','把心裡的疑問寫成一句可問出口的話，找得到資訊的人確認。']},
 empress:{name:'皇后',number:'III',en:'THE EMPRESS',motion:majorScenes.empress,
  upright:['照料會慢慢長大的事','替一件值得長期做的事留出時間。今天先做一次，不急著要求成果。'],
  reversed:['先照顧自己留不住的時間','如果總在照顧別人，今天把一件能交還或延後的事放下。']}
});
for(const [id,card] of Object.entries({...batchTwo,...batchThree,...batchFour,...batchFive,...batchSix,...batchSeven,...batchEight,...batchNine,...batchTen}))if(Object.hasOwn(deckImages,id))cards[id]={...card,motion:majorScenes[id]};
let scene='lovers';
function syncReading(announce=false){
 const key=poses.find(x=>x.checked)?.value||'upright',item=cards[scene];
 const label=key==='reversed'?'逆位':'正位';
 card.dataset.orientation=key;card.dataset.side=shown?'front':'back';
 orientationSeal.textContent=label;read.hidden=!shown;
 readTitle.textContent=label+'｜'+item[key][0];readText.textContent=item[key][1];reportTopic(key);renderQuestionReading();
 if(announce&&shown&&!inSpread)status.textContent='已翻開：'+item.number+' '+item.name+'，'+label;
}
function selectCard(id,announce=true){
 if(busy||!Object.hasOwn(cards,id))return false;
 scene=id;const item=cards[scene];
 shown=false;t=0;last=0;showTime=-10;point=false;px=py=aimX=aimY=0;
 for(const an of [...card.getAnimations(),...sheen.getAnimations()])an.cancel();
 back.classList.remove('off');get('backmark').classList.remove('off');
 front.classList.add('off');get('caption').classList.add('off');
 flip.textContent='翻開樣卡';card.setAttribute('aria-label','翻開樣卡');
 if(front.getAttribute('src')!==deckImages[id]){
   front.src=deckImages[id];ready=front.decode().catch(()=>{});
 }
 front.dataset.cardName=item.number+' '+item.name;
 card.dataset.card=scene;card.dataset.newArt=String(!!item.motion?.kind);
 faceMotion=item.motion;PEA=faceMotion?.light??[263.4,271.1];trails=(faceMotion?.curves??WIND).map(makeTrail);
 cardTitle.textContent=heading.textContent=item.name;cardIndex.textContent=['侍者','騎士','皇后','國王'].includes(item.number)?item.en:item.number+' · '+item.en;
 eyebrow.textContent=item.en+' · '+item.number;
 for(const b of selectors)b.setAttribute('aria-pressed',String(b.dataset.choice===scene));
 get('upright').checked=true;syncReading();
 if(running)draw();
 if(announce)status.textContent='已選：'+item.name+'。點牌翻開。';
 return true;
}
for(const input of poses)input.addEventListener('change',()=>syncReading(true));
new MutationObserver(()=>syncReading(true)).observe(front,{attributes:true,attributeFilter:['class']});
let singleDraw=null;
function singleDisplay(){
 const item=singleDraw;
 if(!item||!selectCard(item.id,false))return;
 get(item.pose).checked=true;
 const redraw=get('drawRandom');redraw.hidden=!item.revealed;redraw.disabled=false;
 if(item.revealed){
  shown=true;showTime=t;resume();
  back.classList.add('off');get('backmark').classList.add('off');
  front.classList.remove('off');get('caption').classList.remove('off');
  flip.disabled=true;flip.textContent='已翻開';
  card.setAttribute('aria-label','已翻開：'+cards[item.id].name);
 }else{
  heading.textContent='免費塔羅';eyebrow.textContent='黑金墨龍';
  card.setAttribute('aria-label','抽一張牌');flip.disabled=false;flip.textContent='抽一張';
 }
 get('hint').textContent='78 張動態牌。翻開前不會顯示牌名。';
 syncReading();
}
function dealSingle(){
 if(busy||inSpread)return;
 const pool=Object.keys(cards);
 singleDraw={id:pool[Math.floor(Math.random()*pool.length)],pose:Math.random()<.5?'upright':'reversed',revealed:false};
 singleDisplay();
}
function singleCommit(){
 if(inSpread||!shown||!singleDraw)return;
 singleDraw.revealed=true;flip.disabled=true;flip.textContent='已翻開';
 card.setAttribute('aria-label','已翻開：'+cards[singleDraw.id].name);
 get('drawRandom').hidden=false;
}
get('drawRandom').addEventListener('click',dealSingle);

const spreadPositions=[
 {name:'現況',prompt:'你現在面對的是什麼？'},
 {name:'盲點',prompt:'哪個細節可能被忽略了？'},
 {name:'下一步',prompt:'今天能做的第一件事是什麼？'}
];
const spreadSection=get('spreadPanel'),spreadButtons=[...spreadSection.querySelectorAll('.spread-slot')];
let spread=[],spreadIndex=0,inSpread=false,spreading=false;
function makeSpread(random=Math.random){
 const pool=Object.keys(cards),out=[];
 for(let i=0;i<3;i++){
  const j=i+Math.floor(random()*(pool.length-i));
  [pool[i],pool[j]]=[pool[j],pool[i]];
  out.push({id:pool[i],pose:random()<.5?'upright':'reversed',revealed:false});
 }
 return out;
}
function renderSpread(){
 spread.forEach((item,i)=>{
  const btn=spreadButtons[i],title=btn.querySelector('strong'),img=btn.querySelector('img'),pos=spreadPositions[i].name;
  btn.setAttribute('aria-pressed',String(i===spreadIndex));
  btn.dataset.revealed=String(item.revealed);
  const label=item.pose==='upright'?'正位':'逆位';
  const src=item.revealed?deckImages[item.id]:back.src;
  if(img.getAttribute('src')!==src)img.src=src;
  img.dataset.reversed=String(item.revealed&&item.pose==='reversed');
  title.textContent=item.revealed?cards[item.id].name:'翻開';
  btn.querySelector('.spread-pose').textContent=item.revealed?label:'';
  btn.setAttribute('aria-label',pos+'：'+(item.revealed?cards[item.id].name+'，'+label:'翻牌'));
 });
 if(spread.length) get('spreadPrompt').textContent=tarotTopics[topicChoice].prompts?.[spreadIndex]??spreadPositions[spreadIndex].prompt;
 renderSpreadSummary();
}
function spreadDisplay(i){
 const item=spread[i];
 if(!item||busy||!selectCard(item.id,false))return false;
 spreadIndex=i;get(item.pose).checked=true;
 heading.textContent=spreadPositions[i].name;
 eyebrow.textContent='三張牌陣';
 get('hint').textContent='三張牌各自翻開。重抽才會換牌。';
 if(item.revealed){
  shown=true;showTime=t;resume();back.classList.add('off');get('backmark').classList.add('off');
  front.classList.remove('off');get('caption').classList.remove('off');
  card.setAttribute('aria-label','已翻開：'+cards[item.id].name);
  flip.textContent='已翻開';flip.disabled=true;
 }else{
  card.setAttribute('aria-label','翻開'+spreadPositions[i].name+'牌');flip.textContent='翻開';flip.disabled=false;
 }
 syncReading();renderSpread();return true;
}
function dealThree(){
 if(busy||spreading)return;
 spread=makeSpread();
 spreadDisplay(0);
 status.textContent='已抽三張牌：現況、盲點、下一步。';
}
function setSpreadMode(v){
 if(busy||spreading||inSpread===v)return;
 inSpread=v;document.body.dataset.spread=String(v);spreadSection.hidden=!v;
 get('singleMode').setAttribute('aria-pressed',String(!v));
 get('threeMode').setAttribute('aria-pressed',String(v));
 for(const input of poses)input.disabled=v;
 get('drawRandom').hidden=v||!singleDraw?.revealed;get('drawRandom').disabled=v;
 if(v){
  if(spread.length)spreadDisplay(spreadIndex);else dealThree();
 }else{
  if(singleDraw)singleDisplay();else dealSingle();
 }
}
function spreadCommit(){
 if(!inSpread||!shown)return;
 const item=spread[spreadIndex];
 item.revealed=true;
 flip.disabled=true;flip.textContent='已翻開';
 const label=item.pose==='upright'?'正位':'逆位';
 renderSpread();
 status.textContent=spreadPositions[spreadIndex].name+'：'+cards[item.id].name+'，'+label;
}
async function activateSpread(i){
 if(busy||spreading)return;
 if(!spreadDisplay(i)||spread[i].revealed)return;
 spreading=true;try{await toggle();}finally{spreading=false;}
}
get('singleMode').addEventListener('click',()=>setSpreadMode(false));
get('threeMode').addEventListener('click',()=>setSpreadMode(true));
get('redealThree').addEventListener('click',dealThree);
spreadButtons.forEach((btn,i)=>btn.addEventListener('click',()=>activateSpread(i)));

const tarotTopics={
 general:{label:'綜合運勢',guide:'想一件最近放不下的事。'},
 love:{label:'愛情',guide:'帶著一個關於相處或感受的問題。',prompts:['你們目前怎麼相處？','哪個感受還沒說清楚？','你可以先怎麼開口？']},
 work:{label:'事業',guide:'帶著一個關於工作、合作或方向的問題。',prompts:['目前工作卡在哪一步？','少了什麼資訊或資源？','今天能先做哪一步？']}
};
const topicCards={"fool":["想認識對方，可以先約一次輕鬆的見面，不急著替關係定義。","想試新方向，先在原職做一個小實驗，別直接押上離職或整份預算。"],"magician":["別指望對方猜到。用一句話說清楚你想一起做什麼。","拿現有人力和工具做一版小成果，帶著成品去談下一步。"],"priestess":["把你親耳聽到的話和自己猜的意思分開，再問一個你真的想知道的問題。","先向掌握原始資料的人確認關鍵條件，不急著在會議上表態。"],"empress":["選一件你們都喜歡、也都做得來的日常。照顧彼此不用犧牲自己的休息。","留固定一段時間在有成長空間的工作上，不用拿一天的產出判斷去留。"],"emperor":["確認兩人對聯絡時間或私人空間的界線，不要把你的習慣當成共同規矩。","先定誰能拍板、誰負責交付，再排時程，不讓責任模糊。"],"hierophant":["你們想要的承諾是什麼？別只按家人或朋友認為「應該」的方式走。","碰到不熟的流程先問做過的人，分清哪些是必要規範、哪些只是沿用習慣。"],"lovers":["各說出一件關係裡最看重的事，再確認有沒有一個彼此都願意的安排。","拿兩個職涯選項比較，把薪資、學習、生活節奏排出先後，再選最符合的。"],"chariot":["如果兩人的步調不同，先訂一件可以一起做的事，不要催對方追上。","把資源集中到一個交付目標，暫停兩件會和它搶時間的工作。"],"strength":["有不滿可以說，但先等自己能把感受講清楚，不需要靠壓過對方證明有理。","遇到強硬質疑，先回應最具體的一點；語氣穩住比搶著辯贏更有用。"],"hermit":["留一晚給自己，整理清楚你需要的是距離、陪伴，還是一場認真的對話。","問自己哪一類工作做完會有成就感，再用這個答案檢查下一份機會。"],"wheel":["最近相處節奏有變，可以重談聯絡方式，不用把短期起伏當成關係的結論。","環境有變時先確認交付與資源的新邊界，再決定還能承諾哪一部分。"],"justice":["各說一件希望對方做到的事，也說出自己願意承擔的部分。","用同一套交付標準比較提案或人選，不要替喜歡的方案換尺。"],"hanged":["暫停追問一下，試著用對方的說法複述問題，再確認你有沒有聽對。","若卡很久，找一位沒參與過的人看流程，請他指出第一個不清楚的環節。"],"death":["先辨認該結束的是一個舊習慣，還是你已不願維持的安排，不把牌當成分手指令。","挑一件確定要停的工作，留下交接，再把空出的時間移往新目標。"],"temperance":["挑一場都能負擔的對話，先只處理一個衝突，不必一晚談完所有舊事。","拆開做得太趕和做得太細的地方，先定一版可交付範圍，再逐步補強。"],"devil":["留意你答應是出於想要，還是怕拒絕就失去對方。可從一次小拒絕練起。","先找出讓你無法拒絕加班或追加任務的條件，再談可替換的安排。"],"tower":["剛發生意外或爭執，先讓彼此有安全和冷靜的空間，不急著在情緒裡做結論。","先保住資料和必要交付，列出受影響的人，再決定哪部分要延期或重做。"],"star":["找一次不用交代進度、也不用證明關係的相處，讓信任慢慢回來。","把遠程目標拆成一週看得見的成果，拿來檢查方向，不拿自己跟全組比較。"],"moon":["沒有把握就問清楚，不用把讀不回訊息當成對方心意的證據。","列出你已核對和還待確認的資訊；關鍵資料沒到之前，不替空白下結論。"],"sun":["把你喜歡的一個相處細節直接告訴對方，比泛泛說「都很好」更有用。","把完成的成果和幫過你的人一起寫進回報，讓功勞有清楚歸屬。"],"judgement":["回頭看你們重複卡在哪件事。這次各選一個真的願意改的做法。","用一次短復盤分清是方向錯還是流程卡，再定下不會重演的修正。"],"world":["把這段相處裡重視的事說一遍，替共同走過的階段留個明確句點。","用交付清單做最後核對，保留操作紀錄，完成後把責任完整交出去。"],"wands":["想主動約見面，就提出一個具體時間，不用等氣氛完美。","對一個想推的點子做最小版本，先換回明確反饋。"],"w02":["想像兩種相處節奏，先問對方願意試哪一種而不是替他選。","比較留在現職與探索新機會的時間成本，先做一個可回頭的嘗試。"],"w03":["約定下一次聯絡的時間，不用靠猜測等對方自己來找你。","把成果交給能使用的人，先約好回收意見的時間。"],"w04":["找理由一起慶祝一件小事，重點是兩人都覺得舒服。","交付達到約定就先收尾，邀請團隊指出哪個做法值得留下。"],"w05":["有分歧時先講結論想解決什麼，不把談話變成搶最後一句。","先寫下評選標準再比方案，讓不同意見都有同一個起點。"],"w06":["肯定對方這次實際做的一件事，不用表演給旁人看。","讓主管知道可量化成果，也同時說清團隊各自的貢獻。"],"w07":["把你要守的界線說具體，其他部分可以商量。","臨時工作擠進來時，說清楚它要取代哪一項既有優先事項。"],"w08":["有想說的就約時間聊，不用一次丟出一長串訊息催對方答完。","進展順利時先把下一個決策點送給對的人，避免資訊落差。"],"w09":["若同樣的摩擦反覆發生，先停一下談底線，不用再假裝能忍。","先照顧快燒完的工時，把能分出去的工作交給隊友。"],"w10":["不必獨自維持所有安排。這週挑一件請對方一起分攤。","把手上任務排出順序，帶著「延一項或少一項」的選擇去談。"],"w11":["興趣來了可以開口邀約；先做一件輕鬆的小事，不喊太大的承諾。","用一個小成果驗證你對新專案的熱情，避免同時答應太多。"],"w12":["遇到強烈好感，仍多看一段日常相處，再談長期承諾。","開工前定一個檢查點，別因衝太快漏掉交接和依賴。"],"w13":["把你自己的喜好講出來，不用為迎合對方縮小自己。","在會議直接提出一個你願意負責的做法，比等人點名實在。"],"w14":["邀請對方參與，不替對方決定；可以提供方向，但把選擇留下。","把成果標準說清楚，再讓負責人選方法，不接管每一步。"],"cups":["先辨認自己渴望的是被理解還是被陪伴，再說出來。","留意哪種工作讓你在意，替它找一個不影響交付的小試作。"],"c02":["各說一件期待與一件底線，找出雙方都能同意的做法。","合作前對齊目標與分工，確認資源和功勞怎麼計入。"],"c03":["不用每次都是兩人約會，找和你們相處自在的朋友一起做件小事。","在團隊交付後點名感謝具體幫忙的人，不只向上報結果。"],"c04":["不想接受邀約時，可以先說需要休息，再決定是不是對人沒有興趣。","先辨別是對工作沒興趣，還是已經過勞；兩者需要不同解法。"],"c05":["一件事讓你失望，就談那件事，不用否定整段相處。","復盤一個失手之處，也寫下還能沿用的環節，不一起丟掉。"],"c06":["分享一段讓你舒服的回憶，再問要不要用現在都喜歡的方式重做。","找出以前做得順的流程，留好處並換掉不再適用的步驟。"],"c07":["把想像的未來和實際相處分開，先確認一個你最在乎的生活習慣。","把選項縮到這週可驗證的一項，不用同時諮詢所有方向。"],"c08":["如果相處已不適合，先確認你想要的距離，再說清楚接下來怎麼聯絡。","換工作前寫下你想離開的條件，才能避免新工作又踩同一個坑。"],"c09":["做一件單純讓兩人開心的事，不必用它衡量關係夠不夠好。","先肯定一個已達成的成果，再想下一個目標是否真值得追。"],"c10":["談你理想的家庭日常時，也讓對方說他重視的是什麼。","比較哪種團隊文化讓你能穩定工作，不只看頭銜。"],"c11":["一句具體的欣賞，比先試探對方的反應更直接。","把有趣但還不成熟的想法寫成草稿，找一個人給明確建議。"],"c12":["若想表達心意，帶上一個你真的做得到的安排，不只說好聽話。","收到有吸引力的邀請，先把期限、工作內容和資源問清楚。"],"c13":["先問對方需要被聽還是需要建議；你也可以說自己今天只能陪多久。","同事來傾訴時，分清傾聽和接手工作，不用兩件一起做。"],"c14":["先說「我需要冷靜一下」，比忍到最後才突然不理人好懂。","情緒高或低都先留個緩衝，再寄出會被轉發的回覆。"],"swords":["用一句不拐彎的話說出你在乎什麼，再讓對方答覆。","把模糊的交辦改寫成可驗收的一句話，發給對方確認。"],"s02":["卡在要不要答應時，先問清楚哪一個條件會改變你的決定。","先找出少了哪個數據或權責資訊，別在兩個不完整的方案間硬選。"],"s03":["難過不用馬上被說服；先找一個能安全說出來的人。","被否決後只保留有用的回饋，不承擔對方帶情緒的評語。"],"s04":["覺得累就先約一個稍後再聊的時間，不把休息做成冷淡。","把耗腦的評估延到精神好一點，現在先整理文件和待辦。"],"s05":["如果吵贏的代價是更難相處，先決定哪一句值得收回。","遇到部門爭執，先定交付標準，不要把會議變成究責。"],"s06":["若要離開反覆消耗的對話，先安排你能休息或求助的地方。","轉職或換組前列出要交接的人、資料與期限，讓離開有落點。"],"s07":["有事可以先保留，但會影響對方決定的事別刻意漏掉。","低調推動沒問題，不過版本、權限和決策仍要讓利害關係人知道。"],"s08":["若你覺得沒得選，先試著說出一件找得到支持的具體需求。","把「不能改」拆成規定與習慣，先向負責人確認一個限制。"],"s09":["睡前先把想問的事記下來，隔天再談，不必在很累的時候追問。","停下反覆猜測，用一封確認訊息問出明確交付或標準。"],"s10":["接受一個做法已經行不通，不代表你必須今天決定整段關係。","已停的專案就寫清取消原因、保留成果和交接人，不再反覆返工。"],"s11":["與其從旁打聽，不如直接問對方一個範圍清楚的問題。","選一筆原始資料親自查，再決定要不要引用別人的摘要。"],"s12":["重要訊息按送出前先讀一次，把猜測拿掉，只留你要談的事。","方向明確時快做沒有問題，但先通知接手人和會受影響的人。"],"s13":["界線可以講得清楚，也可以不把對方標成好或壞的人。","把評語換成可指出的事實和改動，對方才知道怎麼做。"],"s14":["拿同一套界線看自己和對方，不因情緒臨時改規則。","定評估標準後照證據評分，別對熟悉的人多一套例外。"],"coins":["關係想穩下來，就提出一個兩人都方便、也能持續的小安排。","新機會先確認能學到什麼、投入多少時間，再安排第一步。"],"p02":["忙的時候先約一個可行的時間，不用靠兩邊硬撐。","兩項急事撞期，明確說哪件今天交、哪件改約。"],"p03":["一起做事時，把各自負責的部分談明，不用暗中替對方收尾。","用同一份示例交代分工和完成標準，再分頭開始。"],"p04":["想留一點自己的空間，就說明什麼是你想保留的，不以冷淡表達。","先定不能動用的工時或預算，再算你能對追加需求承諾多少。"],"p05":["感覺孤單時可以清楚提一個小請求，不等對方自行看出來。","缺時間、資源或支援就指出缺哪一項，並提一個可行替代。"],"p06":["互相照顧不用每次都等量，但若覺得有負擔，就把期待攤開談。","分配支援前問清各人需要，說明上限及哪些申請先處理。"],"p07":["觀察你們有沒有一起做出改變，不用只等一句口頭保證。","替手上的投入訂一個回看日期，用實際進度決定繼續或停。"],"p08":["挑一個平常容易忽略、但能下次做得更周到的相處細節。","今天只刻意練一個技能，留下前後兩版對照，再換下一項。"],"p09":["享受能獨處的時間，不把彼此需要空間當成疏遠。","盤點你靠自己積累的能力，拿一個具體成果說明價值。"],"p10":["談長期相處安排時，說清楚家務、金錢及照顧的分工，不只看氣氛。","把長期可用的知識整理成團隊找得到的文件，別只有你會做。"],"p11":["小承諾比大宣言更有用，先約一件你肯定做得到的事。","選一個容易維持的練習，每天重做，週末再看進步在哪。"],"p12":["做一件你能持續做到的照顧，比偶爾一次很盛大的安排更可靠。","守住一件能反覆產出成果的例行工作，再慢慢改善流程。"],"p13":["照顧別人時，先確認自己也留到休息與支持。","把人力、工具和休息排進計畫，不靠透支維持成果。"],"p14":["談共同資源時用明確的支出上限，不以金錢代替關心。","新提案除了回報也算維護成本，選能長期負擔的方案。"]};
let topicChoice='general';
const topicButtons=[...document.querySelectorAll('[data-topic]')];
function reportTopic(pose){
 const box=get('topicReading'),source=topicCards[scene],topic=tarotTopics[topicChoice];
 box.hidden=!shown||topicChoice==='general'||!source;
 if(!box.hidden)box.textContent=topic.label+'｜'+source[topicChoice==='love'?0:1];
 else box.textContent='';
}
for(const button of topicButtons)button.addEventListener('click',()=>{
 const id=button.dataset.topic;if(!Object.hasOwn(tarotTopics,id))return;
 topicChoice=id;
 for(const b of topicButtons)b.setAttribute('aria-pressed',String(b===button));
 get('topicGuide').textContent=tarotTopics[id].guide;
 syncReading();
 if(inSpread)renderSpread();
});

const horizons={
 near:{label:'近期',span:'接下來 7 天'},
 future:{label:'未來',span:'接下來 1–3 個月'}
};
// High-specificity terms first. Each context answers a different practical question.
const scenarios=[
 ['careerChange','轉職與去留',/轉職|跳槽|離職|辭職|換工作|換公司|留職|轉行/,['寫出想離開的兩個原因，找一個目標職缺核對它是否真的能改善。','替自己設兩個檢查點：先確認職務與薪資條件，再評估拿到可靠選項後是否要離開。'],'比較現職與新選項對工時、收入、學習的實際差異。'],
 ['interview','面試與求職',/面試|求職|應徵|履歷|錄取|找工作/,['挑一個職缺，準備一段能證明你符合要求的實例，並問清楚下一輪時程。','記下每次面試的回饋、角色條件和跟進日期，用實際訊息更新求職策略。'],'職缺寫的工作，和面談時對方描述的一樣嗎？'],
 ['raise','升遷與薪資',/升遷|加薪|薪資|薪水|升職|談薪|轉正/,['整理一項有證據的成果，問主管升遷或調薪的標準和決定時間。','用主管同意的標準訂兩次對齊時間，記下成果，不只等年度考核。'],'先分清公司標準、主管承諾和你自己估的時間。'],
 ['repair','關係修復',/復合|和好|冷戰|吵架|爭執|道歉|破冰/,['挑一個雙方都方便的時段，只說一件想修復的事；對方不願談時先尊重。','約定一個兩人都能遵守的相處做法，幾週後看是否真的有改變，不只聽承諾。'],'分清你想修復的是某次衝突、相處方式，還是整段關係。'],
 ['contact','聯絡與回覆',/已讀|不回|回訊|回覆我|聯絡|失聯|冷淡|訊息/,['如果要聯絡，用一則簡短、可拒絕的訊息；給對方時間，不靠連發取得答案。','看雙方是否都會主動及回應。長期只有你維繫時，重談你需要的相處頻率。'],'把對方實際做的事，和你對沉默的猜測分開。'],
 ['commitment','承諾與相處',/交往|告白|曖昧|結婚|同居|遠距|伴侶|在一起|感情|戀愛|分手/,['挑一件在意的相處細節直接問，留空間讓對方有不同想法。','觀察雙方是否都願意投入時間、履行約定，再談更長期的安排。'],'不要用塔羅替對方表態；用對話看彼此是否有同樣期待。'],
 ['team','合作與分工',/同事|主管|團隊|分工|合作|夥伴|交接/,['把目前最卡的責任寫成一句話，約一次短對齊：誰做、何時交、怎麼算完成。','約定固定回顧分工的時間，記錄哪件工作反覆漏接，再調整責任。'],'確認你是需要有人做決定、補資源，還是重新說清交付。'],
 ['project','專案與進度',/專案|工作進度|截止|交付|時程|規劃|企劃|工作/,['挑一個能驗證方向的成果，先訂交付日與不做的範圍。','拆出初稿、驗收兩個里程碑，每一關都用可見成果決定是否繼續。'],'先看真正卡住的是方向、資源，還是交付標準。'],
 ['study','學習與考試',/考試|準備考|學習|讀書|備考|證照|課程/,['做一份短題目找出弱點，這週只集中練一類錯法。','用相同題型每隔一段時間再做一次，記錯因和進步，不只記讀了多久。'],'分清楚是不熟、容易看錯、還是做題時間不足。'],
 ['moving','搬遷與變動',/搬家|搬遷|移居|出國|租屋|買房/,['比較兩個選項的通勤、費用與生活需求，先排一次實際查看。','用可負擔上限和生活需求篩掉不合選項，保留一個備案再決定。'],'把一次性的變動和長期承擔的條件分開。'],
 ['resources','金錢與資源',/投資|理財|借錢|花錢|預算|買不買|金錢|賺錢/,['把必要開銷和可延後開銷分開，先確認你承擔得起的上限。','記錄收入、固定支出和風險承受範圍，到約定日期再回顧，不靠牌面決定金錢。'],'不要把解讀當成報酬預測；用能核對的數字比較選項。'],
 ['choice','選擇與取捨',/選|要不要|該不該|該怎麼|抉擇|猶豫|比較|兩個|或是/,['把選項各寫一個不可接受的代價，先試成本最低且能回頭的一項。','寫下改變決定的條件，設一個回頭日期，用新資料而不是一時情緒評估。'],'先找出哪個答案會真的改變你的決定。']
];
const fallback={
 general:['釐清情況',['寫下最想知道的一件事，再列一個本週能查清的線索。','約定一次回頭檢查的時間，用新發生的事判斷方向。'],'把已確定的事和仍在猜的事分開。'],
 love:['相處與感受',['找一個雙方有空的時段，只談一件你在意的相處細節。','觀察你們談過的做法能不能持續幾週，再決定要不要調整關係的步調。'],'別急著猜對方的心意，先看具體言行。'],
 work:['工作方向',['列出一個這週能做的成果，問清楚誰能給你實際回饋。','替目標設一個回顧日期，按成果、資源和意願看要不要往下走。'],'分清你要解決的是工作方向、資源，還是溝通。']
};
const majorAngles={
 fool:'先做一個能回頭的小嘗試',magician:'先用手上已有的資源做出一個結果',
 priestess:'把確定的事和直覺分開',empress:'確認你有時間和力氣長期照顧這件事',
 emperor:'先定界線與責任',hierophant:'找一個有經驗的人問清楚規則',
 lovers:'先比較最看重的條件，再決定取捨',chariot:'定一個共同目標，不同時推所有事情',
 strength:'先把話說穩，再處理衝突',hermit:'先留一點不受打擾的時間想清楚',
 wheel:'列出哪些條件已變，不沿用舊假設',justice:'用同一個標準檢查所有選項',
 hanged:'換一個角度重看卡住的地方',death:'確認哪個舊做法不必再延續',
 temperance:'挑一個可以慢慢調整的做法',devil:'分清楚是你想要，還是怕拒絕',
 tower:'先保住還能掌握的安排',star:'找一件能讓你恢復步調的小事',
 moon:'先核實最容易被猜錯的訊息',sun:'先承認已經順利的部分',
 judgement:'用實際結果回頭檢查舊做法',world:'先收完手上那一段再往前'
};
const suitAngles={w:'先讓想法變成一個小行動',c:'把感受說成對方聽得懂的需求',s:'先找一項能核對的事實',p:'先確認時間、金錢和可用支援'};
function angleFor(card){
 if(Object.hasOwn(majorAngles,card))return majorAngles[card];
 const suit={wands:'w',cups:'c',swords:'s',coins:'p'}[card]??(/^[wcsp][0-9]{2}$/.test(card??'')?card[0]:null);
 return suitAngles[suit]??'先找一件能確認或能自己完成的事';
}
function interpretContext(question,topic,horizon,position=-1,card=null,pose='upright'){
 const raw=Array.from(String(question??'').trim()).slice(0,120).join('');
 const q=raw.normalize('NFKC').toLowerCase();
 const far=horizon==='future',period=horizons[far?'future':'near'];
 const match=scenarios.find(row=>row[2].test(q));
 const [focus,actions,check]=match?[match[1],match[3],match[4]]:(fallback[topic]??fallback.general);
 const action=actions[far?1:0];
 const line=position===1?check:position===0?(far?'先記下目前的狀況，作為之後回看時的對照。':'這幾天先確認一個事實，不急著下結論。')+' '+check:action;
 const bridge=pose==='reversed'?'這張逆位牌的提醒：做決定前，先停一下，'+angleFor(card)+'。':'這張牌的提醒：'+angleFor(card)+'。';
 return {focus,period:period.span,line,bridge,question:raw,matched:Boolean(match)};
}

let questionText='',questionHorizon='near';
const questionInput=get('questionInput');
function renderQuestionReading(){
 const box=get('questionReading');
 box.hidden=!shown;
 renderSpreadSummary();
 if(!shown)return;
 const r=interpretContext(questionText,topicChoice,questionHorizon,inSpread?spreadIndex:-1,scene,card.dataset.orientation);
 get('questionFocus').textContent=r.period+'｜'+(r.question?r.focus:'可以先做');
 get('questionAdvice').textContent=r.line;
 get('questionBridge').textContent=r.bridge;
}
function applyTarotQuestion(){
 questionText=Array.from(questionInput.value.trim()).slice(0,120).join('');
 get('questionStatus').textContent=questionText?'已套用問題，不換牌。':'已清除問題，不換牌。';
 renderQuestionReading();
}
get('questionForm').addEventListener('submit',e=>{e.preventDefault();applyTarotQuestion();});
get('questionClear').addEventListener('click',()=>{questionInput.value='';applyTarotQuestion();questionInput.focus();});
for(const control of document.querySelectorAll('[data-period]'))control.addEventListener('click',()=>{
 const id=control.dataset.period;if(!Object.hasOwn(horizons,id))return;
 questionHorizon=id;
 for(const button of document.querySelectorAll('[data-period]'))button.setAttribute('aria-pressed',String(control===button));
 renderQuestionReading();
});

// Treat positions as fixed. The order in which they were revealed does not affect the summary.
function summarizeSpread(hand,deck,question,topic,horizon){
 if(!Array.isArray(hand)||hand.length!==3||!hand.every(x=>x.revealed))return null;
 if(new Set(hand.map(x=>x.id)).size!==3)return null;
 const view=hand.map(x=>{
  const item=Object.hasOwn(deck,x.id)?deck[x.id]:null;
  if(!item||!['upright','reversed'].includes(x.pose))return null;
  return {name:item.name,clue:item[x.pose]?.[0],pose:x.pose,id:x.id};
 });
 if(view.some(x=>!x?.clue))return null;
 const [now,blind,step]=view;
 const context=interpretContext(question,topic,horizon,2,step.id,step.pose);
 const heading=context.question?context.period+'｜'+context.focus:context.period;
 const first=now.pose==='reversed'?'先整理這個卡點':'先看目前能掌握的部分';
 const check=blind.pose==='reversed'?'再核對還沒說清的地方':'再看一眼可能忽略的地方';
 const focus=first+'：「'+now.clue+'」。'+check+'：「'+blind.clue+'」。';
 const action=step.pose==='reversed'?'先找證據，不急著下決定。'+context.line:context.line;
 return {heading,focus,action,step:'《'+step.name+'》'+(step.pose==='reversed'?'逆位':'正位')+'｜'+step.clue};
}
function renderSpreadSummary(){
 const box=get('spreadSummary');
 const result=inSpread?summarizeSpread(spread,cards,questionText,topicChoice,questionHorizon):null;
 const fields=[
  ['spreadSummaryPeriod',result?.heading],
  ['spreadSummaryFocus',result?.focus],
  ['spreadSummaryStep',result?.step],
  ['spreadSummaryAction',result?.action],
 ];
 if(!result)box.hidden=true;
 for(const [id,value] of fields){
  const node=get(id), next=value??'';
  if(node.textContent!==next)node.textContent=next;
 }
 if(result)box.hidden=false;
 get('jumpReading').hidden=!(inSpread&&shown&&spread[spreadIndex]?.revealed);
 get('backToSpread').hidden=get('jumpReading').hidden;
 get('jumpSummary').hidden=!result;
}
function bringIntoView(target,scrollTarget=target){
 if(!target||!scrollTarget||!target.getClientRects().length)return;
 scrollTarget.scrollIntoView({block:'start',behavior:'instant'});
 target.focus({preventScroll:true});
}
get('jumpReading').addEventListener('click',()=>{
 if(!get('jumpReading').hidden)bringIntoView(readTitle);
});
get('jumpSummary').addEventListener('click',()=>{
 if(!get('jumpSummary').hidden)bringIntoView(get('spreadSummaryTitle'));
});
get('backToSpread').addEventListener('click',()=>{
 if(!get('backToSpread').hidden)bringIntoView(spreadButtons[spreadIndex],spreadSection);
});

function steer(e){if(!running)return;const b=card.getBoundingClientRect();point=true;aimX=Math.max(-1,Math.min(1,2*(e.clientX-b.left)/b.width-1));aimY=Math.max(-1,Math.min(1,2*(e.clientY-b.top)/b.height-1));}
function reset(){point=false;aimX=0;aimY=0;}
card.addEventListener('click',e=>{if(skipClick&&e.detail){skipClick=false;return;}toggle();});flip.addEventListener('click',toggle);
card.addEventListener('pointerdown',e=>{skipClick=false;down=[e.clientX,e.clientY];steer(e);});card.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>9)skipClick=true;steer(e);},{passive:true});
card.addEventListener('pointerleave',reset);card.addEventListener('pointercancel',()=>{down=null;reset();});card.addEventListener('pointerup',e=>{down=null;if(e.pointerType!=='mouse')reset();});
pause.addEventListener('click',()=>motion(!running));
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else resume();});window.addEventListener('pageshow',resume);
dealSingle();motion(running);

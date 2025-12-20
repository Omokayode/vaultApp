import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

export async function POST() {
  try {
    await connectDB();

    const count = await Command.countDocuments();
    if (count > 0) {
      return NextResponse.json({ 
        message: 'Database already has commands. Skipping seed.' 
      });
    }

    const preloaded = [
      {
        title: 'scale STL (surfaceTransformPoints)',
        tags: ['openfoam', 'stl', 'scale'],
        command: 'surfaceTransformPoints "scale=(0.3048 0.3048 0.3048)" constant/geometry/highwayEngHall.stl constant/geometry/highwayEngHall_scale.stl'
      },
      {
        title: 'sbatch with dependency',
        tags: ['slurm', 'batch'],
        command: 'sbatch --dependency=afterok:803906 run.slurm'
      },
      {
        title: 'foamMonitor residuals',
        tags: ['openfoam', 'monitor'],
        command: 'foamMonitor -l postProcessing/residuals/0/residuals.dat'
      },
      {
        title: 'Method 1: modify modular solvers (sed + rename)',
        tags: ['openfoam', 'build', 'sed'],
        command: "sed 's/incompressibleFluid/porousIncompressibleFluid/g' incompressibleFluid.C\nsed -i 's/incompressibleFluid/porousIncompressibleFluid/g' *.* Make/*\nmv incompressibleFluid.C porousIncompressibleFluid.C\nmv incompressibleFluid.H porousIncompressibleFluid.H\nrename 's/incompressibleFluid/porousIncompressibleFluid/g' *.* Make/*"
      },
      {
        title: 'History search (bash up/down search)',
        tags: ['bash', 'history'],
        command: "case $- in\n    *i*)\n         bind '\\\\e[A': history-search-backward\n         bind '\\\\e[B': history-search-forward\n         stty -echoctl\n         ;;\n      *) ;;\nesac"
      },
      {
        title: 'sed tidy terrainLine',
        tags: ['bash', 'sed'],
        command: "sed 's/[(),]//g; /^ *$/d; /^#/d' terrainLine > terrainLine.dat"
      }
    ];

    await Command.insertMany(preloaded);

    return NextResponse.json({ 
      message: `Seeded ${preloaded.length} commands` 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
